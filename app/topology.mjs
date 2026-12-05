const field = (label, options) => ({label, options, initial:options[0]});
const evt = (from,to,layer,summary,detail,fields = {},hex = '') => ({from,to,layer,summary,detail,fields,hex});

function ipv4Header(source,destination,size,ttl) {
  const bytes = new Uint8Array(20);
  const view = new DataView(bytes.buffer);
  bytes[0] = 0x45;
  view.setUint16(2,size);
  view.setUint16(6,0x4000);
  bytes[8] = ttl;
  bytes[9] = 17;
  bytes.set(source.split('.').map(Number),12);
  bytes.set(destination.split('.').map(Number),16);
  let sum = 0;
  for (let i=0;i<20;i+=2) sum += view.getUint16(i);
  while (sum > 0xffff) sum = (sum & 0xffff) + (sum >>> 16);
  view.setUint16(10,(~sum)&0xffff);
  return [...bytes].map(byte=>byte.toString(16).padStart(2,'0')).join(' ');
}

export const topology = {
  title:'Network Topology', description:'Trace an IPv4 datagram across a switch and a configurable router.', module:'N03',
  limits:'Fixed client, switch, router and server. Configure a preset route, router policy, MTU, source NAT, addresses and TTL. No real network traffic, fragmentation, reverse path, ARP cache or stateful conntrack.',
  controls:{
    client:field('Client interface', ['192.0.2.10/24','192.0.2.50/24']),
    endpoint:field('Destination address', ['198.51.100.40','198.51.100.140']),
    route:field('Route table', ['198.51.100.0/24','198.51.100.128/25','No matching route']),
    policy:field('Forward policy', ['Allow UDP','Deny UDP']),
    nat:field('Egress source NAT', ['Off','198.51.100.1']),
    mtu:field('Egress MTU', ['1500','1280']),
    bytes:field('IPv4 total length', ['64','1400']),
    ttl:field('Initial TTL',['64','1']),
  },
  run(config) {
    const {client,endpoint,route,policy,nat,mtu,bytes,ttl} = config;
    const source = client.split('/')[0];
    const total = Number(bytes);
    const hops = Number(ttl);
    const frame = ipv4Header(source,endpoint,total,hops);
    const nodes = ['Client','Switch','Router','Server'];
    const events = [
      evt('Client','Switch','Ethernet','Frame sent toward gateway','The destination is outside the local /24. The Ethernet destination is the gateway’s MAC; the IP destination remains the server’s address.',{
        'Source address':source,'Destination address':endpoint,'Next hop':'192.0.2.1',TTL:hops,'Dont Fragment':true,
      },frame),
      evt('Switch','Router','Ethernet','Switch forwards the frame','This model assumes a learned destination MAC. The switch forwards the frame without changing the IP TTL.'),
    ];
    const outcome = hops===1?'TTL expired'
      : route==='No matching route' || (route.endsWith('/25') && endpoint.endsWith('.40'))?'No route'
      : policy==='Deny UDP'?'Forward policy drop'
      : total>Number(mtu)?'MTU exceeded'
      : 'Delivered';
    if (outcome!=='Delivered') {
      const reasons = {
        'TTL expired':'The router cannot forward a packet when decrementing its TTL would make it zero.',
        'No route':'No configured prefix includes this destination, and the model has no default route.',
        'Forward policy drop':'The configured policy drops UDP on the forwarding path.',
        'MTU exceeded':'The outgoing link cannot carry the whole datagram. DF is set, so fragmentation is unavailable; the router would normally send an ICMP fragmentation-needed error.',
      };
      events.push(evt('Router','Router','IPv4',outcome,reasons[outcome],{Route:route,Policy:policy,MTU:mtu,'IP bytes':total}));
    } else {
      const wireSource = nat==='Off'?source:nat;
      events.push(evt('Router','Server','IPv4','Datagram forwarded','The router selects the route, decrements TTL and applies any configured source translation before sending toward the server.',{
        Route:route,'Source address':wireSource,'Destination address':endpoint,TTL:hops-1,
      },ipv4Header(wireSource,endpoint,total,hops-1)));
      events.push(evt('Server','Server','UDP','Delivered','The server receives the UDP datagram in this one-way model. Delivery beyond this hop requires its own observations.'));
    }
    return {nodes,events,prediction:{ask:'What happens to the datagram?',choices:['Delivered','No route','TTL expired','Forward policy drop','MTU exceeded'],answer:outcome}};
  },
};
