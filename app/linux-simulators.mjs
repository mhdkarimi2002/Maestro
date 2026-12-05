const field = (label, options) => ({label, options, initial:options[0]});
const evt = (from, to, layer, summary, detail, fields = {}) => ({from, to, layer, summary, detail, fields});
const trace = (nodes, events, ask, choices, answer) => ({nodes, events, prediction:{ask, choices, answer}});

const boot = {
  module:'L01', title:'Boot Chain', description:'Find the first failed boundary from firmware to the target.',
  limits:'A single Linux boot path with one root and one additional mount. Actual discovery, GRUB paths and rescue behavior vary by distribution.',
  controls:{firmware:field('Firmware mode',['UEFI','BIOS']),root:field('Root identifier',['Present','Missing']),mount:field('Additional fstab entry',['Present','Missing, required','Missing, nofail'])},
  run({firmware,root,mount}) {
    const events=[evt('Firmware','Loader','Firmware','Select boot entry',firmware==='UEFI'?'UEFI loads an EFI application, commonly from the ESP.':'BIOS starts legacy boot code; this model assumes the loader was installed appropriately.'),
      evt('Loader','Initramfs','Kernel','Start the kernel and early userspace','The loader passes image paths and kernel arguments.')];
    let answer='Default target';
    if (root==='Missing') {
      answer='Initramfs wait';
      events.push(evt('Initramfs','Initramfs','Root',answer,'The requested root cannot be discovered and mounted.'));
    } else {
      events.push(evt('Initramfs','PID 1','System root','Switch to the mounted root','The real root is present. The system starts the main service manager.'));
      if (mount==='Missing, required') answer='Mount dependency fails';
      events.push(evt('PID 1','Target','Units',answer,answer==='Default target'?'The required local mount dependencies succeed or the optional mount does not block the target.':'The required mount prevents the expected target from starting.'));
    }
    return trace(['Firmware','Loader','Initramfs','PID 1','Target'],events,'Where does this boot arrive?',['Default target','Initramfs wait','Mount dependency fails'],answer);
  },
};

const pathLookup = {
  module:'L02', title:'Path and Link Lookup', description:'Resolve a path before and after a name changes.',
  limits:'One directory, one inode and one link. Access checks, mounts and concurrent rename races are excluded.',
  controls:{link:field('Link type',['Symbolic','Hard']),mutation:field('Source action',['Rename','Delete','Keep'])},
  run({link,mutation}) {
    const hard=link==='Hard';
    const ok=hard||mutation==='Keep';
    return trace(['Link','Name','Inode'],[
      evt('Link',hard?'Inode':'Name','Directory','Create an alternate path',hard?'The second name references the original inode.':'The new link stores the relative pathname of the original.'),
      evt('Name','Inode','VFS',mutation,mutation==='Keep'?'The original name remains.':'The original name no longer resolves.'),
      evt('Link',ok?'Inode':'Name','Lookup',ok?'File reachable':'ENOENT',ok?'The remaining path resolves to a live inode.':'The symbolic link itself exists, but following its target fails.'),
    ],'What does opening the link return?',['File reachable','ENOENT'],ok?'File reachable':'ENOENT');
  },
};

const shell = {
  module:'L03',title:'Shell Expansion and Pipeline Status',description:'Observe argument construction and which status the shell reports.',
  limits:'Bash with default splitting and controlled filenames. The trace never executes a command.',
  controls:{quote:field('Expansion',['Unquoted','Double quoted']),failure:field('Pipeline mode',['Default','pipefail'])},
  run({quote,failure}) {
    const words=quote==='Unquoted'?2:1;
    const status=failure==='Default'?0:1;
    return trace(['Shell','Argument list','Producer','Consumer'],[
      evt('Shell','Argument list','Expansion','Expand the value lab disk','Unquoted expansion splits at IFS whitespace. Quoting retains one field.',{Arguments:words}),
      evt('Producer','Consumer','Pipe','Collect both exit codes','The producer fails before producing output. The consumer sees EOF and exits successfully.',{Producer:1,Consumer:0}),
      evt('Consumer','Shell','Status','Aggregate the pipeline status','Without pipefail the last command determines the status.',{Status:status}),
    ],'How many arguments and what pipeline status?',['1 argument / 0','1 argument / 1','2 arguments / 0','2 arguments / 1'],words+' '+(words===1?'argument':'arguments')+' / '+status);
  },
};

const automation = {
  module:'L04',title:'Atomic Report Update',description:'Predict how validation, locks and staging affect the previous result.',
  limits:'One prior output and a same-filesystem rename. Crash durability, signals during rename and network filesystems are outside the model.',
  controls:{lock:field('Lock state',['Free','Held']),input:field('Input',['Valid, different','Valid, same','Invalid'])},
  run({lock,input}) {
    const verdict=lock==='Held'?'Retry later':input==='Invalid'?'Reject and keep prior':input==='Valid, same'?'Keep identical output':'Replace output';
    const events=[evt('Writer','Lock','Lock','Check exclusive access','Only the cooperating holder can start an update.')];
    if (lock==='Free') events.push(evt('Writer','Staging','Validation','Build candidate','The pipeline writes private staging output.',{Input:input}));
    events.push(evt('Staging','Report','Commit',verdict,'Publish a complete valid change only. A rejected or identical candidate leaves the old report intact.'));
    return trace(['Writer','Lock','Staging','Report'],events,'What happens to the report?',['Retry later','Reject and keep prior','Keep identical output','Replace output'],verdict);
  },
};

const packages = {
  module:'L05',title:'Package Trust and Linking',description:'Separate archive trust, dependency resolution and process startup.',
  limits:'Toy package transaction with one direct dependency. No real repository, package execution or signatures.',
  controls:{signature:field('Repository metadata',['Trusted','Untrusted']),dependency:field('Dependency',['Compatible','Unavailable']),loader:field('Application library',['Available','Missing at startup'])},
  run({signature,dependency,loader}) {
    let outcome='Program starts';
    const events=[evt('Repository','Manager','Trust','Verify archive metadata','The configured publisher key anchors the index and its checksums.',{Signature:signature})];
    if (signature==='Untrusted') outcome='Trust fails';
    else {
      events.push(evt('Manager','Package','Install','Evaluate dependencies','The solver compares available versions and constraints.',{Dependency:dependency}));
      if (dependency==='Unavailable') outcome='Dependency fails';
      else if (loader==='Missing at startup') outcome='Loader fails';
    }
    events.push(evt('Package','Process','Outcome',outcome,'The first failing boundary determines the evidence to collect.'));
    return trace(['Repository','Manager','Package','Process'],events,'Which result can the operator expect?',['Program starts','Trust fails','Dependency fails','Loader fails'],outcome);
  },
};

const permissions = {
  module:'L06',title:'Effective ACL Permissions',description:'Follow a named user through directory traversal and the ACL mask.',
  limits:'One non-owner named user on a regular file. Root, capabilities, SELinux, multiple path segments and filesystem restrictions are excluded.',
  controls:{parent:field('Parent traversal',['Allowed','Denied']),mask:field('ACL mask',['Read/write','Read only']),operation:field('Operation',['Write','Read'])},
  run({parent,mask,operation}) {
    const answer=parent==='Denied'?'Traversal denied':mask==='Read only'&&operation==='Write'?'Mask denies access':'Allowed';
    return trace(['User','Directory','File ACL'],[
      evt('User','Directory','Path','Check search permission','A path cannot be resolved through a directory without search access.',{Traversal:parent}),
      ...(parent==='Allowed'?[evt('Directory','File ACL','ACL','Apply the mask','The named user requests rw-. The ACL mask can narrow it.',{Mask:mask,Operation:operation})]:[]),
      evt('File ACL','User','Access',answer,'Evaluation stops at the first access failure.'),
    ],'How does the access check resolve?',['Allowed','Traversal denied','Mask denies access'],answer);
  },
};

const service = {
  module:'L07',title:'Systemd Service Lifecycle',description:'Distinguish ordering failures, process exit and application readiness.',
  limits:'Single service with a toy condition and restart budget. The browser does not modify any local units.',
  controls:{dependency:field('Dependency state',['Active','Failed, required']),process:field('Process startup',['Starts','Bind fails']),ready:field('Readiness configuration',['Present','Missing'])},
  run({dependency,process,ready}) {
    let answer='Active and ready';
    const events=[evt('Target','Dependency','Order','Evaluate requirement and ordering','The model requires the dependency and orders the activation after it.',{State:dependency})];
    if (dependency!=='Active') answer='Start blocked';
    else {
      events.push(evt('Dependency','Process','Start','Attempt exec and listener bind','A process can start and then exit before the socket is ready.',{Process:process}));
      if (process!=='Starts') answer='Process fails';
      else if (ready==='Missing') answer='Active but unready';
    }
    events.push(evt('Process','Probe','Readiness',answer,'Readiness is checked separately from supervisor process state.'));
    return trace(['Target','Dependency','Process','Probe'],events,'What will the operator see?',['Active and ready','Start blocked','Process fails','Active but unready'],answer);
  },
};

const filesystem = {
  module:'L08',title:'Device, Filesystem and Mount',description:'Predict visible capacity and failures at three distinct layers.',
  limits:'A simplified ext4 filesystem. No live device changes, and no quota or inode implementation is simulated.',
  controls:{device:field('Block device',['128 MiB','256 MiB']),filesystem:field('Filesystem',['128 MiB','256 MiB']),uuid:field('fstab source',['Correct UUID','Wrong UUID']),inodes:field('Free inodes',['Available','Exhausted'])},
  run({device,filesystem,uuid,inodes}) {
    const valid=parseInt(device)>=parseInt(filesystem);
    const answer=!valid?'Invalid geometry':uuid!=='Correct UUID'?'Mount source fails':inodes==='Exhausted'?'Cannot create file':filesystem+' visible';
    return trace(['Device','Filesystem','Mount','Process'],[
      evt('Device','Filesystem','Capacity','Read layer sizes','The filesystem cannot safely exceed its backing device. Enlarging the device alone does not grow the filesystem.',{Device:device,Filesystem:filesystem}),
      ...(valid?[evt('Filesystem','Mount','Identity','Resolve the requested UUID','The target path and the source identifier refer to different interfaces.',{UUID:uuid})]:[]),
      evt('Mount','Process','Result',answer,'File creation requires an available inode as well as allocatable data space.'),
    ],'What follows the attempted mount and file creation?',['Invalid geometry','Mount source fails','Cannot create file','128 MiB visible','256 MiB visible'],answer);
  },
};

const recovery = {
  module:'L09',title:'Volume Recovery and Backups',description:'Choose the recovery layer for a failed disk or lost application data.',
  limits:'Toy two-copy RAID1, one consistent snapshot, and one independent backup. Timing and actual storage tools are outside the model.',
  controls:{event:field('Failure',['One mirror leg fails','Accidental deletion','Pool loss']),backup:field('Independent backup',['Verified','Unavailable']),snapshot:field('Local snapshot',['Available','Unavailable'])},
  run(config) {
    const {event,backup,snapshot}=config;
    const answer=event==='One mirror leg fails'?'Use remaining mirror':event==='Accidental deletion'&&snapshot==='Available'?'Restore snapshot':backup==='Verified'?'Restore backup':'No recovery copy';
    return trace(['Volume','Snapshot','Backup','Restore'],[
      evt('Volume','Volume','Fault',event,'The failure determines which layers retain readable data.'),
      evt('Volume','Snapshot','Copies','Check shared failure domains','A local snapshot is lost if its pool is lost.',{Snapshot:snapshot,Backup:backup}),
      evt('Backup','Restore','Result',answer,'Verify restored bytes and application consistency before serving traffic.'),
    ],'Which recovery path remains?',['Use remaining mirror','Restore snapshot','Restore backup','No recovery copy'],answer);
  },
};

const kernel = {
  module:'L10',title:'Kernel, Modules and Devices',description:'Find a mismatch between the running kernel, a module and a device.',
  limits:'A simple module and firmware path. Actual autoload, signatures and probe handling vary.',
  controls:{abi:field('Module compatibility',['Matches running kernel','Version mismatch']),firmware:field('Requested firmware',['Available','Missing']),device:field('Hardware',['Present','Absent'])},
  run({abi,firmware,device}) {
    const answer=abi!=='Matches running kernel'?'Module rejected':device==='Absent'?'No device to bind':firmware==='Missing'?'Probe cannot complete':'Device bound';
    return trace(['Kernel','Module','Bus','udev'],[
      evt('Kernel','Module','Load','Check compatibility and policy','The running kernel controls which module can load.',{ABI:abi}),
      ...(abi==='Matches running kernel'?[evt('Module','Bus','Probe','Check device and firmware','Loading code and binding it to a device are separate events.',{Hardware:device,Firmware:firmware})]:[]),
      evt('Bus','udev','Result',answer,'A device node or userspace name depends on what the kernel registered.'),
    ],'Which outcome is supported?',['Module rejected','No device to bind','Probe cannot complete','Device bound'],answer);
  },
};

const maintenance = {
  module:'L11',title:'Timers and Clock Corrections',description:'Predict what happens after downtime and which clock to use for durations.',
  limits:'One calendar event is missed while the timer is inactive. Wall-clock correction and persistent catch-up are modeled separately.',
  controls:{timer:field('Calendar timer',['Persistent','Non-persistent']),clock:field('Wall clock',['Stable','Steps backward'])},
  run({timer,clock}) {
    const runs=timer==='Persistent';
    const duration=clock==='Stable'?'unchanged wall estimate':'use monotonic';
    return trace(['Wall clock','Timer','Service'],[
      evt('Wall clock','Timer','Calendar','Observe a missed schedule','The timer was not active at the planned time.',{Clock:clock}),
      evt('Timer','Service','Activation',runs?'Catch up once':'Wait for the next event','An activated persistent calendar timer may account for a missed run. A duration calculation has an independent clock choice.',{Duration:duration}),
    ],'Which timer result follows activation?',['Catch up once','Wait for the next event'],runs?'Catch up once':'Wait for the next event');
  },
};

const printing = {
  module:'L12',title:'Desktop and Print Queue',description:'Locate where an accepted print job stops progressing.',
  limits:'One job and one network printer. No display program, CUPS daemon or external endpoint runs in the browser.',
  controls:{queue:field('Queue',['Started','Stopped']),format:field('Document',['Supported','Unsupported']),backend:field('Virtual printer',['Reachable','Unavailable'])},
  run({queue,format,backend}) {
    const answer=queue==='Stopped'?'Held by queue':format==='Unsupported'?'Format processing fails':backend==='Unavailable'?'Backend waits or retries':'Delivered';
    return trace(['Application','Scheduler','Filter','Backend'],[
      evt('Application','Scheduler','Submit','Assign job identifier','Scheduler acceptance is only the first boundary.',{Queue:queue}),
      ...(queue==='Started'?[evt('Scheduler','Filter','Format','Prepare the document','The conversion step must emit a format the backend and device can consume.',{Format:format})]:[]),
      evt('Filter','Backend','Result',answer,'Inspect job state and the first failed processing or transport boundary.'),
    ],'Where does the print job arrive?',['Held by queue','Format processing fails','Backend waits or retries','Delivered'],answer);
  },
};

const configuration = {
  module:'L13',title:'Desired State and Drift',description:'Decide when a configuration change should notify a handler.',
  limits:'Toy single template. Check mode and reload are symbolic; module support, remote transport and runtime failures vary.',
  controls:{state:field('Current file',['Matches','Drifted']),mode:field('Run mode',['Apply','Check']),configuration:field('Candidate',['Valid','Invalid'])},
  run({state,mode,configuration}) {
    const answer=state==='Matches'?'No change':mode==='Check'?'Predict change':configuration==='Invalid'?'Reject candidate':'Apply and notify';
    return trace(['Inventory','Task','File','Handler'],[
      evt('Inventory','Task','Desired state','Select the target and variables','A small batch limits the number of systems changed before verification.'),
      evt('Task','File','Compare','Compare rendered and live state','Check mode does not demonstrate that the live handler or service start will succeed.',{State:state,Mode:mode}),
      evt('File','Handler','Decision',answer,'Only an applied, validated change notifies the modeled handler.'),
    ],'What does this run do?',['No change','Predict change','Reject candidate','Apply and notify'],answer);
  },
};

export const linuxSimulators = {boot,pathLookup,shell,automation,packages,permissions,service,filesystem,recovery,kernel,maintenance,printing,configuration};
