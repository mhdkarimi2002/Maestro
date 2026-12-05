import { linuxSimulators } from './linux-simulators.mjs';
import { hardwareSimulators } from './hardware-simulators.mjs';
import { topology } from './topology.mjs';

const event = (from, to, layer, summary, detail, fields = {}, hex = '') => ({ from, to, layer, summary, detail, fields, hex });
const field = (label, options, initial = options[0]) => ({label, options, initial});
const prediction = (ask, choices, answer) => ({ask, choices, answer});
const step = (layer, summary, detail, fields) => event(layer, layer, layer, summary, detail, fields);

function header(source, destination, sequence, ack, flags, window) {
  const bytes = new ArrayBuffer(20);
  const view = new DataView(bytes);
  view.setUint16(0, source);
  view.setUint16(2, destination);
  view.setUint32(4, sequence);
  view.setUint32(8, ack);
  view.setUint16(12, 0x5000 | flags);
  view.setUint16(14, window);
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join(' ');
}

export const simulators = {
  ...hardwareSimulators,
  ...linuxSimulators,
  topology,
  bytes: {
    title: 'Byte Inspector', description: 'Read the same wire bytes in two orders.', module: 'F01',
    limits: 'The model reads an unsigned 16-bit field. It does not parse a complete IP or TCP header.',
    controls: { order: field('Byte order', ['Big-endian', 'Little-endian']), sample: field('Wire bytes', ['00 50', '01 bb', 'ff 00']) },
    run({order, sample}) {
      const [a,b] = sample.split(' ').map(value => parseInt(value, 16));
      const first = order === 'Big-endian' ? a : b;
      const second = order === 'Big-endian' ? b : a;
      const value = first * 256 + second;
      const options = [...new Set([a * 256 + b, b * 256 + a, a + b])].sort((x,y) => x-y).map(String);
      return {
        nodes: ['Byte 0', 'Byte 1', 'Value'],
        prediction: prediction('What unsigned decimal value will the decoder return?', options, String(value)),
        events: [
          event('Byte 0','Byte 1','Wire','Read two adjacent octets', 'The byte sequence is preserved in transit.', { Bytes: sample }, sample),
          event('Byte 1','Value','Decode','Apply positional weights', 'The selected byte order determines which octet has weight 256.', { 'High octet': first, 'Low octet': second }),
          event('Value','Value','Result','Return ' + value, first + ' × 256 + ' + second + ' = ' + value, {Decimal:value}),
        ],
      };
    },
  },
  syscall: {
    title: 'System Call Explorer', description: 'Follow a file open across the privilege boundary.', module: 'F07',
    limits: 'Logical Linux flow. Ignores symlinks, LSM/seccomp, racing path changes, error precedence and page cache detail.',
    controls: { target: field('Target', ['Present, readable','Missing path','Present, denied']) },
    run({target}) {
      const answer = { 'Present, readable':'File descriptor', 'Missing path':'ENOENT', 'Present, denied':'EACCES' }[target];
      return {
        nodes: ['Application','libc','Kernel','Filesystem'],
        prediction: prediction('What does the caller observe?', ['File descriptor','ENOENT','EACCES'], answer),
        events: [
          event('Application','libc','User mode','Call open()', 'The source-level function accepts a pathname and flags.', { Flags:'O_RDONLY' }),
          event('libc','Kernel','Syscall ABI','Enter the kernel', 'The wrapper arranges registers for Linux; the CPU changes privilege while executing the kernel handler. glibc commonly uses openat here.'),
          event('Kernel','Filesystem','VFS','Resolve pathname and check access', 'The kernel walks directories in the process filesystem view and applies access checks.', { Target:target }),
          event('Kernel','Application','Return','Caller sees ' + answer, answer === 'File descriptor' ? 'A per-process descriptor now refers to an open file description.' : 'The libc wrapper reports -1 and sets errno.'),
        ],
      };
    },
  },
  cpu: {
    title: 'CPU Scheduling', description: 'Explore runnable work, contention and quota on one CPU.', module: 'F02',
    limits: 'Discrete round robin with an optional shared budget, fixed two-unit tasks and zero context-switch cost. Linux fair scheduling is more complex.',
    controls: { arrival: field('Task B arrival tick', ['0','1','2']), quota: field('Group budget per 3 ticks', ['3','1','2']), demand: field('Task A CPU ticks', ['2','3','4']) },
    run({arrival, quota, demand}) {
      const queue = [];
      const tasks = [{name:'A', at:0, left:Number(demand)}, {name:'B', at:Number(arrival), left:2}];
      let used = 0;
      const events = [];
      let firstFinished = '';
      for (let tick = 0; tasks.some(task => task.left > 0); tick++) {
        if (tick % 3 === 0) used = 0;
        queue.push(...tasks.filter(task => task.at === tick));
        const waiting = queue.map(task => task.name).join(', ');
        if (!queue.length || used >= Number(quota)) {
          events.push(step('CPU', 'Tick ' + tick + (queue.length ? ' · throttled' : ' · idle'), 'No task runs in this interval.', { 'Run queue':waiting || 'Empty', Used:used }));
          continue;
        }
        const task = queue.shift();
        task.left--;
        used++;
        if (task.left) queue.push(task);
        else if (!firstFinished) firstFinished = task.name;
        events.push(event('Run queue','CPU','Scheduling','Tick ' + tick + ' · task ' + task.name, task.left ? 'The task returns to the queue tail.' : 'The task finishes.', { 'Run queue before dispatch':waiting, 'Task ticks remaining':task.left, 'Group ticks used':used }));
      }
      return { nodes:['A','B','Run queue','CPU'], prediction:prediction('Which task completes first?', ['A','B'], firstFinished), events };
    },
  },
  tcp: {
    title:'TCP Packet Flow', description:'Inspect sequence numbers, acknowledgements and bounded loss.', module:'N04',
    limits:'Single IPv4 TCP connection with no options or checksums in the illustrative hex. RTT is fixed and one data retry uses a toy timeout. This model omits congestion and receive-window dynamics.',
    controls:{ path:field('Router policy', ['Allow','Drop SYN']), loss:field('First data segment', ['Deliver','Lose once']), size:field('Payload bytes', ['4','12','32']), rtt:field('RTT in milliseconds', ['20','80','200']) },
    run({path,loss,size,rtt}) {
      const end = 101 + Number(size);
      const packet = (from,to,label,detail,seq,ack,flags,time) => {
        const fromClient = from === 'Client';
        const [source,dest] = fromClient ? [49152, 8080] : [8080, 49152];
        return event(from,to,'TCP',label,detail,{ 'Time (ms)':time,'Source port':source,'Destination port':dest,Sequence:seq,Acknowledgement:ack,Window:4096 },header(source,dest,seq,ack,flags,4096));
      };
      const half = Number(rtt) / 2;
      const events = [packet('Client','Server','SYN','Client proposes initial sequence number 100.',100,0,2,0)];
      if (path === 'Drop SYN') {
        events.push(event('Router','Router','IPv4','SYN dropped','The toy forwarding policy discards the SYN. The server sees nothing.',{'Drop reason':'Router policy'}));
        return {nodes:['Client','Router','Server'], prediction:prediction('Will the client receive a SYN-ACK?', ['Yes','No'],'No'), events};
      }
      events.push(
        packet('Server','Client','SYN, ACK','Acknowledge 101 because SYN occupies one sequence number.',700,101,18,half),
        packet('Client','Server','ACK','An ACK with no data occupies zero sequence numbers.',101,701,16,2*half),
        packet('Client','Server',loss === 'Lose once' ? 'Data dropped' : 'Data','The payload starts at sequence 101.',101,701,24,2*half),
      );
      if (loss === 'Lose once') events.push(packet('Client','Server','Retransmit','The sender repeats the same byte range after its timer expires.',101,701,24,6*half));
      events.push(packet('Server','Client','Cumulative ACK','The ACK is the next sequence number expected. It does not report application processing.',701,end,16,(loss === 'Lose once' ? 7 : 3)*half));
      return {nodes:['Client','Router','Server'], prediction:prediction('What acknowledgement number follows successful payload delivery?', ['101',String(end-1),String(end)],String(end)), events};
    },
  },
  transport: {
    title:'Transport Loss Comparison', description:'Compare ordering and recovery in TCP, UDP and QUIC.', module:'N05',
    limits:'Established path; two small data transfers with one optional loss. QUIC uses two streams. This model omits handshakes, ACK ranges, congestion details and timing.',
    controls:{ protocol:field('Transport', ['TCP','UDP','QUIC']), loss:field('First transmission', ['Lose A','Deliver A']) },
    run({protocol,loss}) {
      const dropped = loss === 'Lose A';
      const udp = protocol === 'UDP';
      const quic = protocol === 'QUIC';
      const decision = !dropped ? 'A then B' : udp ? 'Only B' : quic ? 'B then A' : 'A then B';
      const transportLayer = protocol === 'QUIC' ? 'QUIC over UDP' : protocol;
      const events = [
        event('Sender','Receiver',transportLayer,dropped?'A lost in transit':'A delivered', dropped?'A does not reach the receiver on the first attempt.':'The receiver can read A from its transport interface.',{Stream:quic?'0':udp?'Datagram A':'Connection'}),
        event('Sender','Receiver',transportLayer,dropped&&!udp&&!quic?'B arrives but waits':'B delivered', dropped&&!udp&&!quic?'B is beyond a gap in the ordered TCP sequence space. The application cannot read it yet.':quic?'B belongs to a different stream. Ordered delivery on that stream does not require A.':'Datagram or stream bytes for B are available.',{Stream:quic?'4':udp?'Datagram B':'Connection'}),
      ];
      if (dropped && !udp) events.push(
        event('Sender','Receiver',transportLayer,'Recover A',quic?'Send the missing STREAM frame data in a new QUIC packet with a new packet number.':'Retransmit bytes at the original sequence range. Filling the gap makes both ranges readable.'),
      );
      events.push(event('Receiver','Application',transportLayer,decision,
        dropped&&udp?'UDP provides no built-in retransmission. Applications decide whether and how to recover.':dropped&&quic?'Streams have separate ordered delivery. They can still be constrained by common connection-level limits.':'The displayed order follows the transport delivery rules for this trace.'));
      return {nodes:['Sender','Receiver','Application'],prediction:prediction('Which delivery order will the application observe?', ['A then B','B then A','Only B'],decision),events};
    },
  },
  dns: {
    title:'DNS Resolution', description:'Walk the delegation chain and inspect cached answers.', module:'N06',
    limits:'Synthetic private hierarchy using .test. No real DNS queries. CNAMEs, DNSSEC, retries, aggressive negative caching and multiple servers are excluded.',
    controls:{ cache:field('Recursive cache', ['Cold','Fresh','Expired']), health:field('Authoritative response', ['Known record','Missing name','Unreachable']) },
    run({cache,health}) {
      const events = [event('Client','Resolver','DNS','Query api.lab.test. A','The stub asks its configured recursive resolver.')];
      if (cache === 'Fresh') {
        events.push(event('Resolver','Client','DNS','Cache hit','The positive answer is still valid for this resolver. No authoritative query occurs.',{ Address:'192.0.2.40', 'TTL remaining':24 }));
      } else {
        events.push(
          event('Resolver','Root','DNS','Discover delegation','The private root returns a referral for test.'),
          event('Resolver','Delegation','DNS','Discover lab.test.','The test. server refers the resolver to the lab.test. authority.'),
          event('Resolver','Authority','DNS','Query authority','The resolver follows the referral and asks for the original name.'),
          event('Authority','Resolver','DNS',health, health === 'Known record' ? 'Return A 192.0.2.40 with TTL 60.' : health === 'Missing name' ? 'Return NXDOMAIN with zone SOA for negative caching.' : 'The resolver eventually reports SERVFAIL after receiving no usable upstream answer.'),
        );
      }
      const result = cache === 'Fresh' || health === 'Known record' ? 'Address' : health === 'Missing name' ? 'NXDOMAIN' : 'SERVFAIL';
      events.push(event('Resolver','Client','DNS',result,'The stub receives the resolver outcome.',{Result:result}));
      return {nodes:['Client','Resolver','Root','Delegation','Authority'],prediction:prediction('What will the stub receive?', ['Address','NXDOMAIN','SERVFAIL'],result), events};
    },
  },
  tls: {
    title:'TLS Request Inspector', description:'Trace HTTPS from transport to identity checks.', module:'W05',
    limits:'TLS 1.3 full handshake over TCP only. Certificate checks are symbolic. No real keys, cryptography, session resumption or browser policy.',
    controls:{ host:field('Reference identity', ['api.lab.test','127.0.0.1']), trust:field('Lab root CA', ['Trusted','Unknown']), time:field('Certificate time', ['Valid','Expired']), protocol:field('ALPN overlap', ['http/1.1','None']) },
    run({host,trust,time,protocol}) {
      const outcome = protocol === 'None' ? 'ALPN failure' : trust === 'Unknown' ? 'Trust failure' : time === 'Expired' ? 'Validity failure' : host !== 'api.lab.test' ? 'Identity failure' : 'HTTP 200';
      const events = [
        event('Client','Server','TCP','Transport established','A successful TCP handshake only shows this port is reachable.'),
        event('Client','Server','TLS','ClientHello','Client sends a key share and offers ALPN. DNS names can be sent in SNI.',{ SNI:host === 'api.lab.test' ? host : 'Absent for IP literal', ALPN:'http/1.1' }),
      ];
      if (protocol !== 'None') events.push(
        event('Server','Client','TLS','ServerHello','Key agreement inputs are established. Later main-handshake messages are protected by handshake traffic keys.'),
        event('Server','Client','TLS','EncryptedExtensions and Certificate','The server selects ALPN and presents a leaf certificate.',{ALPN:protocol,SAN:'DNS:api.lab.test'}),
        event('Server','Client','TLS','CertificateVerify and Finished','Verify the signature over the handshake context and the Finished transcript authentication. Separately check the chain, clock and reference identity.'),
      );
      events.push(outcome === 'HTTP 200'
        ? event('Server','Client','HTTP','HTTP 200','The client completes its Finished and makes an authenticated HTTPS request.',{ Path:'/health/ready' })
        : event('Client','Client','TLS',outcome,'The protected HTTP exchange cannot proceed.',{ Boundary:outcome }));
      return {nodes:['Client','Server'], prediction:prediction('Which outcome is observed first?', ['ALPN failure','Trust failure','Validity failure','Identity failure','HTTP 200'],outcome),events};
    },
  },
};

export function simulate(id, values) {
  if (!Object.hasOwn(simulators, id)) throw Error('Unknown simulator.');
  const model = simulators[id];
  for (const [key, config] of Object.entries(model.controls)) {
    if (!config.options.includes(values[key])) throw Error('Invalid value for ' + config.label + '.');
  }
  return model.run(values);
}
