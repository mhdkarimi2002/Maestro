const field = (label, options) => ({label, options, initial:options[0]});
const evt = (from, to, layer, summary, detail, fields = {}) => ({from, to, layer, summary, detail, fields});
const trace = (nodes, events, ask, choices, answer) => ({nodes, events, prediction:{ask, choices, answer}});

const dma = {
  module:'F03', title:'DMA and Interrupts', description:'Follow a device request through address translation and completion.',
  limits:'Synthetic latency units, one buffer and a simplified IOMMU. Real NUMA and interrupt timing depend on hardware, drivers and workload.',
  controls:{
    mapping:field('Device mapping',['Valid','Unmapped']),
    locality:field('Memory location',['Local','Remote']),
    notification:field('Completion policy',['Immediate','Coalesced']),
  },
  run({mapping,locality,notification}) {
    const events = [
      evt('CPU','RAM','MMU','Translate the CPU pointer','The CPU access uses its own page table or cached TLB entry.',{Virtual:'0x7f000080',Physical:'0x320080'}),
      evt('CPU','Device','PCIe','Post a DMA descriptor','The driver submits a bus-visible address and rings the queue doorbell.',{IOVA:'0xa0000080'}),
    ];
    const mapped = mapping==='Valid';
    if (mapped) {
      events.push(evt('Device','RAM','IOMMU','DMA writes into the mapped buffer','The device translates its address to the same physical frame and retains the offset.',{'I/O address':'0xa0000080','CPU physical':'0x320080','Transfer units':locality==='Local'?3:7}));
      events.push(evt('Device','CPU','IRQ','Notify and wake','The driver observes completion and makes the waiting thread eligible to run.',{'Notification units':notification==='Immediate'?1:4}));
    } else {
      events.push(evt('Device','Device','IOMMU','Reject the unmapped DMA address','The IOMMU rejects the device access. The CPU mapping alone cannot authorize it.',{Fault:'Unmapped 0xa0000080'}));
    }
    const answer = !mapped?'DMA fault':locality==='Remote'?'Remote completion':'Local completion';
    return trace(['CPU','Device','RAM'],events,'Which path completes the request?',['Local completion','Remote completion','DMA fault'],answer);
  },
};

const durability = {
  module:'F04',title:'Storage Durability',description:'Predict write survival and relate operation size to throughput.',
  limits:'Single write, idealized acknowledged flush and no torn writes or device faults. A protected cache is assumed to survive the modeled power event.',
  controls:{
    mode:field('Application acknowledgement',['Buffered write','Successful fsync']),
    drive:field('Write-back cache',['Volatile','Power-loss protected']),
    outage:field('Later writeback before outage',['None','Reaches controller']),
    size:field('Mean request size',['4 KiB','64 KiB']),
  },
  run({mode,drive,outage,size}) {
    const events=[evt('Application','Kernel','Write','Dirty page accepted','The file data has entered the kernel page cache.',{Size:size, IOPS:2000,'MiB/s':size==='4 KiB'?'7.8125':'125'})];
    const flush = mode==='Successful fsync';
    const controller = flush || outage==='Reaches controller';
    if (controller) events.push(evt('Kernel','Controller','Block','Controller receives data','The controller may acknowledge ordinary writes from cache.',{Cache:drive}));
    if (flush) events.push(evt('Controller','Media','Flush','fsync completes','The model assumes flush compliance and a successful return.'));
    const survives = flush || (controller && drive==='Power-loss protected');
    events.push(evt('Controller','Media','Power event',survives?'Write survives':'Write lost',survives?'Bytes reached stable media or an assumed protected controller store.':'The remaining bytes were only in volatile storage.'));
    return trace(['Application','Kernel','Controller','Media'],events,'Does this write survive the modeled outage?',['Write survives','Write lost'],survives?'Write survives':'Write lost');
  },
};

const nic = {
  module:'F05',title:'NIC Receive Path',description:'Locate corruption and receive drops at different boundaries.',
  limits:'Toy Ethernet receive path with preset batches; real counters and offload observation points vary by device and driver.',
  controls:{
    link:field('Physical frames',['Clean','CRC errors']),
    ring:field('Available receive buffers',['8','2']),
    steering:field('Flow distribution',['One queue','Two queues']),
  },
  run({link,ring,steering}) {
    const bad=link==='CRC errors'?2:0;
    const available=Number(ring)*(steering==='Two queues'?2:1);
    const drops=Math.max(0,8-bad-available);
    const answer=drops&&bad?'Both boundaries':drops?'Ring pressure':bad?'Link corruption':'All delivered';
    const events=[
      evt('PHY','MAC','Ethernet','Validate frame checksums','Some corrupted frames are discarded at validation.',{Arrivals:8,'CRC errors':bad}),
      evt('MAC','RX ring','DMA','Assign descriptors','The steering preset changes how many buffers are available for this batch.',{'Available buffers':available,'Ring drops':drops}),
      evt('RX ring','Driver','NAPI','Poll completed descriptors','The driver consumes completed receives and can replenish descriptors.',{Delivered:8-bad-drops}),
    ];
    return trace(['PHY','MAC','RX ring','Driver'],events,'Where do the modeled losses occur?',['All delivered','Link corruption','Ring pressure','Both boundaries'],answer);
  },
};

const contract = {
  module:'F06', title:'Process Data Contract',description:'Find the first failed boundary from native lookup to a decoded object.',
  limits:'Runs a small preset model. Browser code does not execute C, Python, YAML or Git.',
  controls:{
    lookup:field('Native lookup',['Found','Missing']),
    payload:field('Output type',['Integer','Boolean','Malformed JSON']),
  },
  run({lookup,payload}) {
    const found=lookup==='Found';
    const parsed=payload!=='Malformed JSON';
    const answer=!found?'Native lookup':!parsed?'JSON syntax':payload==='Boolean'?'Schema':'Accepted';
    const events=[evt('C producer','C producer','Pointer',found?'Item pointer returned':'Guard detects NULL',found?'A known item is available.':'The producer reports a controlled error before emitting data.')];
    if (found) {
      events.push(evt('C producer','JSON parser','Stream','Read stdout','The process boundary passes bytes only.',{Payload:payload}));
      if (parsed) events.push(evt('JSON parser','Validator','Schema',answer,payload==='Boolean'?'A boolean is syntactically valid but violates the count contract.':'The required fields and count type match.'));
      else events.push(evt('JSON parser','JSON parser','Syntax','Parse fails','The parser cannot construct a value.'));
    }
    return trace(['C producer','JSON parser','Validator'],events,'Where does processing stop?',['Accepted','Native lookup','JSON syntax','Schema'],answer);
  },
};

const process = {
  module:'F08',title:'Process Lifecycle',description:'Step through fork, exit, blocking reads and reaping.',
  limits:'A few task states are modeled. Signal delivery, kernel scheduler internals and namespace-specific parent selection are simplified.',
  controls:{
    activity:field('Child activity',['Exit','Wait on pipe','Compute']),
    parent:field('Parent action',['Wait','Delay wait']),
  },
  run({activity,parent}) {
    const events=[evt('Parent','Child','Task','fork creates child','The child starts with a distinct PID.',{PID:302,PPID:301})];
    let answer;
    if (activity==='Exit') {
      events.push(evt('Child','Parent','Exit','Status becomes collectible','The child has no runnable instructions left.',{State:'Z'}));
      if (parent==='Wait') events.push(evt('Parent','Child','Wait','Reap child','wait consumes the exit status and removes the remaining child entry.'));
      answer=parent==='Wait'?'Reaped':'Zombie';
    } else {
      answer=activity==='Wait on pipe'?'Sleeping':'Runnable';
      events.push(evt('Child','Kernel','Scheduling',answer,activity==='Wait on pipe'?'An empty pipe with an open writer gives the child nothing to read yet.':'The child has work and can be dispatched. Waiting in the parent does not block the child’s CPU work.'));
    }
    return trace(['Parent','Child','Kernel'],events,'What is the child’s final modeled state?',['Reaped','Zombie','Sleeping','Runnable'],answer);
  },
};

const memory = {
  module:'F09',title:'Virtual Memory and COW',description:'Trace page faults and which frame a parent can read after a child writes.',
  limits:'Two processes and small pages. Capacity is fixed for the toy data frames; page tables, eviction and real Linux OOM policy are outside the model.',
  controls:{
    mapping:field('Mapping after fork',['Private','Shared']),
    frames:field('Available data frames',['2','1']),
    action:field('Child access',['Write C','Read']),
  },
  run({mapping,frames,action}) {
    const copy=mapping==='Private'&&action==='Write C';
    const capacity=!(copy&&frames==='1');
    const changed=mapping==='Shared'&&action==='Write C';
    const answer=!capacity?'Write blocked':changed?'Parent reads C':'Parent reads P';
    const events=[
      evt('Parent','Frame P','Fault','First touch allocates the page','The parent’s mapping receives a frame and writes P.',{Frames:1}),
      evt('Parent','Child','Fork','Child maps the original frame','Both virtual mappings initially reference the same physical page.',{Mode:mapping,Frames:1}),
      evt('Child',copy&&capacity?'Frame C':'Frame P','Access',answer,
        !capacity?'There is no spare frame for the private copy. This model reports the bound directly.':copy?'The child receives a copy; the parent’s original page does not change.':changed?'Both processes still refer to the same shared frame.':'A read can still use the original frame.',
        {Frames:copy&&capacity?2:1}),
    ];
    return trace(['Parent','Child','Frame P','Frame C'],events,'What follows the child access?',['Parent reads P','Parent reads C','Write blocked'],answer);
  },
};

const descriptors = {
  module:'F10',title:'File Descriptor Lifetime',description:'Inspect naming changes, file references and final space reclamation.',
  limits:'One inode, one open description, with an optional duplicated descriptor or remaining hard link. No snapshots, memory maps or delayed writeback.',
  controls:{
    handles:field('Open descriptors',['One','Two via dup']),
    links:field('Names before unlink',['One','Two hard links']),
  },
  run({handles,links}) {
    const second=handles==='Two via dup';
    const hard=links==='Two hard links';
    const answer=hard?'Name still owns inode':second?'Descriptor still owns inode':'Reclaimable';
    const events=[
      evt('Name','Inode','VFS','Open the named file','Name lookup finds the inode and open creates a description.',{Links:hard?2:1,Descriptors:second?2:1}),
      evt('Name','Inode','Unlink','Remove one directory entry','Existing descriptors still reach the original file.',{Links:hard?1:0}),
      evt('Process','Inode','Close',answer,hard?'The remaining hard link still names the inode.':second?'The duplicated descriptor keeps the open description referenced.':'No name and no open descriptor remain in this model.',{Descriptors:second?1:0}),
    ];
    return trace(['Process','Name','Inode'],events,'What remains after unlink and one close?',['Reclaimable','Descriptor still owns inode','Name still owns inode'],answer);
  },
};

export const hardwareSimulators = {dma,durability,nic,contract,process,memory,descriptors};
