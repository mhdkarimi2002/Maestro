# Infrastructure Engineering Academy — Master curriculum and website specification

**Version:** 1.0 · **Source indexes checked:** 2026-12-05 · **Language:** English

**Purpose:** Give this file to Codex as the authoritative curriculum and product brief for a personal, interactive engineering learning website. The learner is a working junior DevOps engineer. The goal is independent engineering ability, not just certification or memorization.

## 1. Non-negotiable learning sequence

Hardware and OS fundamentals → Linux foundations → networking → web protocols and security → advanced Linux (all LPIC tracks, Linux-only portion) → Docker → OCI/container runtimes → distributed application systems → Kubernetes → production engineering.

Linux-native experiments come first. Docker must not be required for completing a Linux lab. Kubernetes must not be required for mastering Docker. LPIC-305 Docker and orchestration objectives are deliberately deferred to D/R/K modules rather than introducing them prematurely. Distributed systems fundamentals are introduced in A17 before HA and revisited in S01–S03 before Kubernetes. This is a linear primary path with explicit cross-module prerequisites, not a claim that every tool is a direct runtime dependency. Kubernetes need not run Docker Engine.

The curriculum contains **106 modules in 10 stages**, with a planning budget of **1,605 hours** (~24.7 months at 15 h/week). Hours are approximate stage budgets, not fixed course lengths. Certification-depth modules remain part of the complete path, but may be assessed at a lower depth than production-critical modules. Optional version-specific branches are explicitly marked. Do not equate time spent with mastery.

| Stage | Hours | Modules |
|---|---:|---:|
| F — Computer hardware, programming and operating systems | 70 | 10 |
| L — Linux foundations and administration | 150 | 13 |
| N — Networking: from wires to Linux packet processing | 180 | 10 |
| W — Web protocols, application architecture and cryptography | 150 | 10 |
| A — Advanced Linux, network services and LPIC-3 | 290 | 21 |
| D — Docker engineering and OCI image delivery | 180 | 13 |
| R — Container runtime internals and Kubernetes interface foundations | 55 | 3 |
| S — Distributed application systems and reliability | 70 | 3 |
| K — Kubernetes engineering | 360 | 20 |
| P — Production infrastructure engineering and final integration | 100 | 3 |

## 2. Teaching contract (applies to every module)

Every comma-separated curriculum theme below is a teaching objective; split or combine into coherent atomic lessons. Preserve stable module IDs. A module is a syllabus unit, not a finished lesson. Codex must generate original, technically verified lessons, not copy documentation or display a list of headings as a lesson.

For every lesson, supply:

1. Prerequisite links and a short diagnostic of existing knowledge; optional test-out for proven competence.
2. A motivating production problem; definitions and mental model; annotated architecture/sequence diagram; mechanism from first principles; concrete worked example; implementation-specific versus protocol-guaranteed behavior; alternatives and trade-offs; common misconceptions; failure modes; connections to previous and future modules.
3. An interactive prediction exercise **before** the solution (e.g. select a route, predict syscall result, inspect certificate chain, calculate effective resource requests). Show stepwise feedback and explain wrong choices.
4. A guided lab with setup, exact tested commands, flags explained, sample input/output, expected observations, verification, rollback, cleanup and estimated time. Pin versions and distributions; label simulated output; do not fabricate results.
5. An independent lab with task and acceptance conditions, not an immediate recipe. Provide staged hints: conceptual, diagnostic, command-level, then solution on request.
6. A failure scenario with a hidden root cause, realistic evidence, at least two plausible hypotheses, safe diagnostic actions, minimal remediation, verification and an RCA template. Reward evidence and recovery, not random restarts.
7. Retrieval practice: 5+ short free-response questions, 3+ prediction/interpretation tasks, a compare/contrast prompt and at least one transfer question from a later layer. Include answer/rationale and misconception tags; do not expose answers before an attempt unless learner explicitly reveals.
8. Assessment rubric covering explain, implement, troubleshoot, design/trade-offs. Save evidence, confidence and weak concepts. Schedule reviews at 1, 3, 7, 14 and 30 days, adjusting after failed recalls.
9. Official references at the level of the relevant document/section, with source URL, verified date, software version, and whether example was executed. Cite upstream docs in authored lessons; never invent an API, flag or source.

### Mastery policy

Level 0 unseen; 1 recognizes terms; 2 explains mechanism; 3 implements independently; 4 diagnoses unfamiliar failure; 5 designs and defends trade-offs. Core modules require level 4 and stage capstones require level 5. Certification-depth modules require at least level 2 plus relevant hands-on exam-style exercises (deeper if seeking that credential). Version-aware lessons may use analysis of official docs/recorded evidence when unsupported; do not mark a real lab as passed based on a simulation. Pass a stage gate through evidence and a practical challenge; allow manual override/test-out with reason. A quiz score alone is not sufficient. Repeated failures enqueue targeted review rather than resetting all progress.

### Lab environments and safety

- Default hardware assumption: a 16 GB Linux laptop; 1–2 GB lightweight VMs where suitable; run only needed machines. Use Ubuntu/Debian and a supported RPM-family distro. QEMU/KVM or VirtualBox. Separate NAT for updates from isolated private networks. Use snapshots and disposable disks. Larger Ceph/FreeIPA/HA/Windows labs require additional resources or explicitly labeled simulation/recorded evidence; real completion stays pending.
- Browser-only labs: deterministic protocol or state simulations, trace analysis, code/config editors and small safe computations. Simulation is not a real kernel or cluster. Provide a real-VM alternative and clear limitations.
- Local native labs: downloadable scripts/fixtures and instructions for manual execution on disposable VMs. The website itself should run without Docker or Kubernetes initially. Docker/Kubernetes are later learning targets, not deployment prerequisites for the website.
- Optional live execution integration is a separate, opt-in phase. Use a disposable VM per session, bounded CPU/RAM/disk/process/time, isolated network/egress allowlist, no host mounts, no real credentials, no unrestricted host shell or Docker socket, authenticated local service and automatic teardown. An arbitrary command runner in the web server is unacceptable. Never interpret learner code as server-side JavaScript or shell. Use allowlisted tasks and verifiers, not interpolated shell strings. Do not execute arbitrary commands through a browser API.
- Every destructive lab has a scope banner and preflight: verify target VM, namespace or disk, snapshot, list affected objects, validate backups; show cleanup and recovery. No production cluster credentials or real company endpoints. Use synthetic secrets, .test domains, documentation IP ranges or private lab ranges. Do not instruct broad firewall flushes, uncontrolled resource exhaustion, forced storage recovery or disabling security controls on actual hosts.

## 3. Complete ordered module catalog



## Stage F — Computer hardware, programming and operating systems

**Estimated effort:** 70 h. No Docker or Kubernetes required. Use hardware inspection and small native programs; reserve destructive tests for VMs.

Reference families: [OSTEP](https://pages.cs.wisc.edu/~remzi/OSTEP/), [Linux man pages](https://man7.org/linux/man-pages/), [Linux kernel](https://docs.kernel.org/)


### F01 — Data representation and machine architecture

**Prerequisites:** None  
**Track:** core

**Theory objectives:**
- Binary and hex
- signed integers
- bit masks
- byte order
- Unicode
- machine instructions
- registers
- x86-64 vs ARM64
- ISA vs microarchitecture

**Guided practical work:** Convert CIDR masks and byte sequences by hand; inspect a compiled program with file and objdump.

**Troubleshooting / independent exercise:** Decode a network header with incorrect endianness.

**Mastery gate / active recall:** Explain why an ARM64 executable cannot normally run natively on x86-64 and distinguish encoding from encryption.


### F02 — CPU, caches and concurrency

**Prerequisites:** F01  
**Track:** core

**Theory objectives:**
- Sockets
- cores
- SMT
- fetch/decode/execute
- pipelines
- cache hierarchy
- cache lines
- locality
- branch prediction
- clock vs IPC
- frequency and thermal throttling
- NUMA

**Guided practical work:** Inspect lscpu and sysfs; benchmark sequential vs random access and 1 vs multiple threads.

**Troubleshooting / independent exercise:** Investigate why CPU utilization increases without proportional throughput.

**Mastery gate / active recall:** Predict effects of cache misses, affinity and SMT; explain logical vs physical CPU.


### F03 — Memory and I/O hardware

**Prerequisites:** F02  
**Track:** core

**Theory objectives:**
- DRAM
- SRAM
- ECC
- memory channels
- controllers
- MMU
- TLB
- PCIe
- DMA
- interrupts
- IOMMU
- GPU and accelerators

**Guided practical work:** Inspect dmidecode where allowed, lspci and /proc/interrupts; measure memory bandwidth in a VM or host-safe benchmark.

**Troubleshooting / independent exercise:** Compare memory-local and remote access on NUMA hardware or simulate with recorded data.

**Mastery gate / active recall:** Trace an I/O interrupt and explain why DMA does not eliminate all CPU work.


### F04 — Storage hardware and durability

**Prerequisites:** F03  
**Track:** core

**Theory objectives:**
- HDD
- NAND
- SATA/SAS/NVMe
- block sizes
- queues
- IOPS
- latency
- throughput
- random vs sequential
- TRIM
- endurance
- write amplification
- power-loss protection
- RAID controller caches
- SMART

**Guided practical work:** Use fio only on a disposable file with bounded size and duration; compare read patterns and synchronous writes; inspect SMART read-only.

**Troubleshooting / independent exercise:** Diagnose a synthetic high-latency disk trace and distinguish saturation from low throughput.

**Mastery gate / active recall:** Explain why successful write() does not guarantee persistence.


### F05 — NICs and server hardware

**Prerequisites:** F03  
**Track:** core

**Theory objectives:**
- Ethernet PHY
- NIC queues
- rings
- IRQ
- offloads
- RSS/RPS/RFS/XPS
- NAPI preview
- firmware BIOS/UEFI
- TPM
- BMC/IPMI/Redfish
- UPS
- rack failure domains
- SR-IOV

**Guided practical work:** Inspect ethtool capabilities, counters and driver; sketch server topology including redundant power/network.

**Troubleshooting / independent exercise:** Interpret dropped packets vs CRC errors and thermal throttling evidence.

**Mastery gate / active recall:** Explain physical vs virtual NIC, offload effects on packet captures and failure domains.


### F06 — Programming foundations for systems engineers

**Prerequisites:** F01  
**Track:** core

**Theory objectives:**
- C basics
- pointers
- arrays
- stack/heap
- structs
- compilation
- Python basics
- exceptions
- tests
- JSON
- YAML
- Git commits/branches/diffs/reverts
- Git secrets hygiene

**Guided practical work:** Write small C and Python programs; compile with debug symbols; version source and tests in Git.

**Troubleshooting / independent exercise:** Fix a segmentation fault in a tiny local program and a failing unit test.

**Mastery gate / active recall:** Explain pointer vs value, compiled vs interpreted execution, and why a Git revert differs from reset.


### F07 — Operating system architecture and system calls

**Prerequisites:** F02, F03, F06  
**Track:** core

**Theory objectives:**
- Kernel/user mode
- system calls
- traps
- interrupts
- monolithic vs microkernel
- POSIX
- system call ABI
- libc
- error numbers
- ELF and dynamic linker

**Guided practical work:** Trace a file-open operation using strace; compare static and dynamic programs with readelf and ldd on trusted binaries.

**Troubleshooting / independent exercise:** Investigate ENOENT caused by a missing interpreter or loader.

**Mastery gate / active recall:** Trace application -> libc -> syscall -> kernel -> device and explain return to user mode.


### F08 — Processes, threads and scheduling

**Prerequisites:** F07  
**Track:** core

**Theory objectives:**
- fork
- execve
- clone
- wait
- PID/PPID
- thread groups
- context switches
- runnable/blocked states
- scheduling policies
- signals
- process groups
- zombies
- orphans

**Guided practical work:** Write a fork/wait demo, inspect /proc and pstree; compare CPU-bound and sleeping processes.

**Troubleshooting / independent exercise:** Reproduce a zombie and a blocked process; distinguish them from a CPU hog.

**Mastery gate / active recall:** Explain why kill -9 does not immediately resolve every stuck task and why a parent must reap children.


### F09 — Virtual memory and concurrency

**Prerequisites:** F07, F08  
**Track:** core

**Theory objectives:**
- Address spaces
- page tables
- demand paging
- faults
- COW
- mmap
- malloc
- stack/heap
- IPC
- pipes
- shared memory
- sockets
- mutexes
- semaphores
- race conditions
- deadlock
- atomics
- memory ordering basics

**Guided practical work:** Observe copy-on-write and page faults; build a thread counter with and without locking; inspect mappings.

**Troubleshooting / independent exercise:** Fix a deadlock or race and identify a growing allocation.

**Mastery gate / active recall:** Explain private vs shared mappings and why RSS is not equivalent to unique physical memory.


### F10 — I/O and filesystem abstractions

**Prerequisites:** F04, F07, F09  
**Track:** core

**Theory objectives:**
- File descriptors
- open/read/write/close
- blocking/nonblocking
- poll/epoll
- asynchronous I/O
- VFS
- inodes
- dentries
- buffered/direct I/O
- fsync
- journaling basics

**Guided practical work:** Build a simple program that opens, renames and unlinks a file; observe fd lifetime; compare synchronous and buffered writes.

**Troubleshooting / independent exercise:** Investigate a deleted file still consuming disk space.

**Mastery gate / active recall:** Explain descriptor vs pathname and trace a file write through the page cache to a device.


## Stage L — Linux foundations and administration

**Estimated effort:** 150 h. LPIC-1 and early LPIC-2. Use Debian/Ubuntu and an RPM distribution. Study the modern default first, then exam-specific legacy alternatives.

Reference families: [LPI-1](https://www.lpi.org/our-certifications/exam-101-102-objectives/), [LPI-2](https://www.lpi.org/our-certifications/exam-201-202-objectives/), [LPI learning](https://learning.lpi.org/), [Linux man pages](https://man7.org/linux/man-pages/), [systemd](https://www.freedesktop.org/software/systemd/man/latest/)


### L01 — Distributions, installation and boot

**Prerequisites:** F05, F07  
**Track:** core

**Theory objectives:**
- GNU/Linux
- distro families
- FHS
- BIOS/UEFI
- MBR/GPT
- GRUB2
- kernel command line
- initramfs
- root discovery
- systemd targets
- SysV runlevels
- shutdown/rescue
- installer partitions
- USB/device discovery
- udev

**Guided practical work:** Install two minimal VMs; inspect boot logs and dependencies; snapshot then recover a bad fstab entry.

**Troubleshooting / independent exercise:** Recover boot failure using console/rescue and explain root cause.

**Mastery gate / active recall:** Draw power-on to PID 1; recover without reinstalling.


### L02 — Command line and filesystem navigation

**Prerequisites:** L01  
**Track:** core

**Theory objectives:**
- Paths
- file types
- metadata
- links
- wildcards
- man/info
- find/locate
- file/stat
- permissions basics
- archives/compression
- checksum tools
- file moves and copies
- streams
- sed ranges
- dd on disposable files
- cpio
- xz
- gzip
- bzip2
- tar
- command hashing

**Guided practical work:** Build a tree with links, hidden files and archives; find files by metadata and validate checksums.

**Troubleshooting / independent exercise:** Identify broken symlinks, wrong paths and accidental glob expansion in a toy tree.

**Mastery gate / active recall:** Predict hardlink vs symlink behavior after rename/unlink.


### L03 — Shell execution and text processing

**Prerequisites:** L02, F08  
**Track:** core

**Theory objectives:**
- Bash login/nonlogin shells
- startup files
- env/export
- PATH
- expansions
- quoting
- substitution
- pipes
- redirects
- file descriptors
- jobs
- regex BRE/ERE
- grep/sed/awk/cut/sort/uniq/tr/xargs
- jq/yq
- editors vi/vim

**Guided practical work:** Parse synthetic access logs and JSON; demonstrate separate stdout/stderr and pipeline exit statuses.

**Troubleshooting / independent exercise:** Debug a script with whitespace and unquoted variable bugs.

**Mastery gate / active recall:** Explain shell expansion order and why a pipeline exit status may hide a failure.


### L04 — Bash programming and automation

**Prerequisites:** L03, F06  
**Track:** core

**Theory objectives:**
- Functions
- arrays
- tests
- loops
- argument parsing
- exit status
- errexit pitfalls
- pipefail
- traps
- mktemp
- flock
- retries
- idempotency
- shellcheck
- Bats
- Python vs Bash
- Git-based change control

**Guided practical work:** Write a tested health-report script; handle errors and reruns safely.

**Troubleshooting / independent exercise:** Recover interrupted runs and parallel lock conflicts.

**Mastery gate / active recall:** Write an idempotent script without tutorial; prove failures propagate.


### L05 — Packages, repositories and linking

**Prerequisites:** L01, F07  
**Track:** core

**Theory objectives:**
- APT/dpkg
- DNF/YUM/RPM
- Zypper
- package metadata
- signatures and trust
- dependency resolution
- source builds
- make
- ldconfig
- shared libraries
- repository pinning
- upgrade/rollback
- alternate distributions
- Debian package states
- rpm queries
- rpm2cpio
- package verification
- package cache
- library search paths

**Guided practical work:** Build and install a small package; inspect trusted dependencies and repository signatures; test updates on snapshot.

**Troubleshooting / independent exercise:** Diagnose missing shared libraries and incompatible package dependencies.

**Mastery gate / active recall:** Explain package signature vs TLS and safe rollback limitations.


### L06 — Users, groups and permissions

**Prerequisites:** L02  
**Track:** core

**Theory objectives:**
- UID/GID
- supplementary groups
- passwd/shadow/group
- useradd/usermod
- account aging
- sudo
- su
- chmod/chown
- umask
- SUID/SGID
- sticky bit
- ACLs
- default ACLs
- directory execute bit

**Guided practical work:** Create service users and shared directories with ACLs; test as multiple identities.

**Troubleshooting / independent exercise:** Fix Permission denied without chmod 777 or broad root privileges.

**Mastery gate / active recall:** Predict effective access for a directory and file with ACL mask.


### L07 — Process management and systemd

**Prerequisites:** F08, L03, L06  
**Track:** core

**Theory objectives:**
- ps/top/pstree
- nice/renice
- signals
- sessions
- foreground/background
- systemd units/services/targets/sockets/timers/paths
- dependency vs ordering
- restart behavior
- environment
- journal
- SysV init legacy

**Guided practical work:** Run a native API under a dedicated service account; set dependencies, restart limits, graceful stop and health verification.

**Troubleshooting / independent exercise:** Investigate a service restart loop, missing environment and port conflict.

**Mastery gate / active recall:** Explain Requires vs After; distinguish process exit, supervision and readiness.


### L08 — Filesystems, partitions and mounts

**Prerequisites:** F10, L06  
**Track:** core

**Theory objectives:**
- Block and character devices
- partition tools
- ext2/3/4
- XFS
- Btrfs
- FAT/exFAT
- filesystem metadata
- mount flags
- UUID/LABEL
- fstab
- automount
- fsck
- quotas
- inode exhaustion
- sparse files
- tmpfs
- swap
- filesystem labels
- tune2fs
- dumpe2fs
- xfs tools
- SMART
- systemd mount units

**Guided practical work:** Use loop-backed files or extra VM disks; create/resize filesystems where supported, mount by UUID, configure quota and tmpfs.

**Troubleshooting / independent exercise:** Recover inode exhaustion and a bad mount; compare df/du.

**Mastery gate / active recall:** Choose safe filesystem resize steps and explain mount vs device vs filesystem.


### L09 — LVM, RAID, encrypted disks and backups

**Prerequisites:** L08, F04  
**Track:** core

**Theory objectives:**
- PV/VG/LV
- thin pools
- snapshots
- md RAID levels
- recovery
- dm-crypt/LUKS
- block mapping
- archive/rsync
- backup types
- Borg/Restic
- recovery testing
- RPO/RTO
- RAID metadata and geometry
- hot spares
- partitionable arrays
- RAID containers
- reshape
- mdadm monitoring
- linear and striped LVs
- pvmove
- LVM RAID
- filesystem-specific shrink restrictions
- thick pools
- tape/archive concepts

**Guided practical work:** Create LVM on spare virtual disks; expand safely; simulate RAID member failure; encrypt a loop disk; back up and restore app data.

**Troubleshooting / independent exercise:** Diagnose thin-pool exhaustion and restore a damaged copy.

**Mastery gate / active recall:** Explain redundancy vs backup and snapshot consistency; demonstrate verified recovery.


### L10 — Kernel administration and devices

**Prerequisites:** L01, F07  
**Track:** core

**Theory objectives:**
- Kernel configuration
- modules/modprobe
- sysctl
- /proc
- /sys
- udev rules
- firmware
- DKMS
- kernel ABI
- kernel build
- initramfs rebuild
- kernel upgrade/rollback
- panic/crash dumps
- hotplug

**Guided practical work:** Build or install a lab kernel and boot it in a VM; inspect module parameters and udev events.

**Troubleshooting / independent exercise:** Recover incompatible module or booted wrong kernel; use console logs.

**Mastery gate / active recall:** Explain how a module, device node and driver relate and why sysctl scope matters.


### L11 — Time, locale, jobs and maintenance

**Prerequisites:** L07  
**Track:** core

**Theory objectives:**
- Hardware/system clocks
- monotonic/realtime
- timezone
- tzdata
- locale/encoding
- cron/anacron/at
- systemd timers
- chrony/NTP/ntpd legacy
- logrotate
- rsyslog/journald
- remote logging
- user notices
- capacity housekeeping
- mail queues and aliases
- syslog facilities and priorities
- system-wide shell profiles
- log retention
- NTP queries

**Guided practical work:** Configure chrony and timezone; create timer, log rotation and centralized logs; measure clock drift.

**Troubleshooting / independent exercise:** Investigate timer missed execution and time skew; use VM-only clock adjustments.

**Mastery gate / active recall:** Explain why TLS and distributed systems depend on wall-clock correctness but durations should use monotonic clocks.


### L12 — Desktop, printing and accessibility

**Prerequisites:** L05, L07  
**Track:** certification-depth

**Theory objectives:**
- X11
- Wayland comparison
- display managers
- X configuration
- remote desktop concepts
- accessibility
- CUPS queues
- printer management
- basic mail transport and aliases

**Guided practical work:** Run a graphical VM and configure a virtual print queue; inspect display environment and mail aliases.

**Troubleshooting / independent exercise:** Diagnose stuck queue or display startup issue.

**Mastery gate / active recall:** Explain display server vs window manager and how CUPS queues jobs. Exam-focused, lower production priority.


### L13 — Reproducible server configuration

**Prerequisites:** L04, L05, L06, L07, L11  
**Track:** core

**Theory objectives:**
- Ansible inventory
- roles
- handlers
- variables precedence
- templates
- check/diff mode caveats
- secret handling
- idempotency
- safe batches
- rollback
- cloud-init basics

**Guided practical work:** Automate baseline packages, users, time, SSH config validation and service deployment on two VMs.

**Troubleshooting / independent exercise:** Run twice and introduce configuration drift; fix with a safe rollout.

**Mastery gate / active recall:** Demonstrate reproducibility and explain when scripting is preferable to configuration management.


## Stage N — Networking: from wires to Linux packet processing

**Estimated effort:** 180 h. Use isolated VM networks and namespaces, Wireshark captures and native socket programs. Network theory before Docker and Kubernetes.

Reference families: [LPI-1](https://www.lpi.org/our-certifications/exam-101-102-objectives/), [LPI-2](https://www.lpi.org/our-certifications/exam-201-202-objectives/), [LPI-303](https://www.lpi.org/our-certifications/exam-303-objectives/), [IETF RFCs](https://www.rfc-editor.org/), [TCP RFC 9293](https://www.rfc-editor.org/rfc/rfc9293), [QUIC RFC 9000](https://www.rfc-editor.org/rfc/rfc9000), [DNS RFC 1034](https://www.rfc-editor.org/rfc/rfc1034), [DNS RFC 1035](https://www.rfc-editor.org/rfc/rfc1035), [Linux kernel](https://docs.kernel.org/)


### N01 — Models, encapsulation and Ethernet

**Prerequisites:** F01, F05, L02  
**Track:** core

**Theory objectives:**
- OSI vs TCP/IP
- LAN/WAN
- packet switching
- frames/packets/segments
- unicast/broadcast/multicast/anycast
- latency/jitter/loss
- Ethernet frame and FCS
- MAC learning
- ARP
- switching
- flooding
- broadcast domains

**Guided practical work:** Capture ARP and Ethernet traffic; build a Linux bridge and inspect FDB.

**Troubleshooting / independent exercise:** Diagnose stale neighbor state or wrong VLAN using captures.

**Mastery gate / active recall:** Draw encapsulation and distinguish switch forwarding from IP routing.


### N02 — IPv4, IPv6 and addressing

**Prerequisites:** N01  
**Track:** core

**Theory objectives:**
- CIDR
- masks
- subnet arithmetic
- private/public
- link-local
- IPv4/IPv6 headers
- TTL/hop limit
- ICMP/ICMPv6
- NDP
- SLAAC
- DHCPv4/v6
- address scopes
- MTU
- fragmentation and PMTUD

**Guided practical work:** Design and configure subnets; capture DHCP or NDP; calculate usable ranges with exceptions such as /31.

**Troubleshooting / independent exercise:** Detect overlapping ranges, wrong subnet mask and missing gateway.

**Mastery gate / active recall:** Calculate address plans and explain why IPv6 routers do not fragment packets.


### N03 — Linux network configuration and routing

**Prerequisites:** N02, L07  
**Track:** core

**Theory objectives:**
- iproute2
- routes and longest prefix
- connected/default routes
- forwarding
- policy routing
- source addresses
- asymmetric routes
- rp_filter
- Netplan
- NetworkManager
- systemd-networkd
- legacy ifconfig/route/netstat
- persistent configs

**Guided practical work:** Connect three VM networks through a Linux router, inspect ip route get and test persistence.

**Troubleshooting / independent exercise:** Repair wrong next hop and asymmetric route using non-destructive checks.

**Mastery gate / active recall:** Predict path for a destination given multiple prefixes and policies.


### N04 — TCP and socket programming

**Prerequisites:** N03, F10  
**Track:** core

**Theory objectives:**
- TCP byte stream
- handshake
- seq/ack
- windows
- retransmission
- SACK
- RTT/RTO
- congestion/flow control
- MSS
- Nagle
- delayed ACK
- states
- listen backlog
- keepalive
- resets
- half-close
- ephemeral ports

**Guided practical work:** Write a native Python TCP client/server; capture handshake and close; inject bounded loss with netem.

**Troubleshooting / independent exercise:** Diagnose connection refused, timeout, reset and CLOSE_WAIT with ss and captures.

**Mastery gate / active recall:** Explain what TCP guarantees and why a successful send is not application-level acknowledgement.


### N05 — UDP, QUIC and transport tradeoffs

**Prerequisites:** N04  
**Track:** core

**Theory objectives:**
- Datagrams
- ports
- checksums
- loss/reordering
- multicast
- QUIC streams
- connection IDs
- TLS integration
- migration
- head-of-line blocking scope

**Guided practical work:** Build UDP echo and compare loss with TCP; inspect a local QUIC capture after W05 if supported.

**Troubleshooting / independent exercise:** Explain why UDP traffic can fail while TCP works on same host.

**Mastery gate / active recall:** Choose transport for DNS, streaming or reliable APIs and justify tradeoffs.


### N06 — DNS resolution and server operations

**Prerequisites:** N03, N04, N05  
**Track:** core

**Theory objectives:**
- Root/TLD/authoritative/recursive/stub
- delegation
- glue
- A/AAAA/CNAME/MX/TXT/PTR/NS/SRV/SOA/CAA
- TTL/negative cache
- UDP/TCP
- truncation
- search/ndots
- /etc/hosts
- NSS
- resolv.conf
- resolved
- BIND
- Unbound
- zone transfers
- split DNS

**Guided practical work:** Create private zone and secondary; use dig, trace, getent and packet capture; test TTL and search suffixes.

**Troubleshooting / independent exercise:** Diagnose NXDOMAIN, SERVFAIL, timeout and stale cached result.

**Mastery gate / active recall:** Trace cold lookup, compare stub vs recursive and explain why DNS uses TCP as well as UDP.


### N07 — Netfilter, NAT and firewalls

**Prerequisites:** N03, N04  
**Track:** core

**Theory objectives:**
- Netfilter hooks
- conntrack states
- nftables
- iptables/ip6tables
- SNAT/DNAT/MASQUERADE
- PAT
- stateful/stateless filtering
- firewalld/UFW
- IP sets
- logging
- TCP wrappers legacy

**Guided practical work:** Build isolated router with outbound NAT and inbound forwarding; capture both sides; inspect conntrack.

**Troubleshooting / independent exercise:** Fix blocked forward path and a wrong DNAT rule; reset only lab rules.

**Mastery gate / active recall:** Draw INPUT/OUTPUT/FORWARD paths and explain NAT vs firewall.


### N08 — Virtual networking and overlays

**Prerequisites:** N07  
**Track:** core

**Theory objectives:**
- Network namespaces
- veth pairs
- bridge FDB
- VLANs/trunks
- STP
- bonding/LACP
- TUN/TAP
- macvlan/ipvlan
- OVS
- VXLAN/Geneve/GRE
- VTEP
- underlay/overlay
- encapsulation overhead
- RSTP
- bonding modes active-backup and 802.3ad plus other Linux bond algorithms
- persistent redundant interfaces

**Guided practical work:** Connect namespaces on two VMs via VXLAN; measure MTU and inspect interfaces/bridge FDB.

**Troubleshooting / independent exercise:** Reproduce MTU black hole and overlapping subnet in isolated network.

**Mastery gate / active recall:** Trace same-host vs cross-host packet and calculate tunnel overhead for chosen encapsulation.


### N09 — VPN and advanced routing

**Prerequisites:** N08  
**Track:** core

**Theory objectives:**
- WireGuard
- OpenVPN
- IPsec
- tunnels vs encryption
- BGP AS/peering/prefixes
- OSPF basics
- ECMP
- VRRP
- FRRouting
- spine-leaf
- SDN
- network ACLs

**Guided practical work:** Build private tunnel and FRR topology; advertise a lab prefix and simulate link failure.

**Troubleshooting / independent exercise:** Diagnose stale routing advertisement or wrong AllowedIPs using local evidence.

**Mastery gate / active recall:** Explain BGP route selection basics and distinguish VPN, overlay and routing protocol.


### N10 — Network performance and kernel datapath

**Prerequisites:** N07, N08, F05  
**Track:** core

**Theory objectives:**
- Socket buffers
- queue disciplines
- tc shaping/netem
- NIC offloads
- RSS/RPS/XPS/NAPI
- eBPF maps/verifier
- XDP
- tc hooks
- conntrack pressure
- throughput vs latency

**Guided practical work:** Use bounded iperf3, ss, ethtool, nstat, tcpdump and tc; inspect a simple approved BPF example where supported.

**Troubleshooting / independent exercise:** Identify drops, retransmits or socket exhaustion from metrics and captures.

**Mastery gate / active recall:** Explain where packets can be dropped, how offloads affect capture, and when XDP differs from ordinary socket path.


## Stage W — Web protocols, application architecture and cryptography

**Estimated effort:** 150 h. Build a native web stack first. No containerized prerequisite labs. Revisit the same service later in Docker and Kubernetes.

Reference families: [IETF RFCs](https://www.rfc-editor.org/), [HTTP semantics RFC 9110](https://www.rfc-editor.org/rfc/rfc9110), [HTTP/1.1 RFC 9112](https://www.rfc-editor.org/rfc/rfc9112), [HTTP/2 RFC 9113](https://www.rfc-editor.org/rfc/rfc9113), [HTTP/3 RFC 9114](https://www.rfc-editor.org/rfc/rfc9114), [TLS 1.3 RFC 8446](https://www.rfc-editor.org/rfc/rfc8446), [OAuth security RFC 9700](https://www.rfc-editor.org/rfc/rfc9700), [OIDC core](https://openid.net/specs/openid-connect-core-1_0.html), [OWASP](https://owasp.org/)


### W01 — Browser and application architecture

**Prerequisites:** N06, F06  
**Track:** core

**Theory objectives:**
- URLs/URIs
- origin
- browser parsing/rendering
- cache
- cookies
- client/server
- HTML/CSS/JS essentials
- static/dynamic content
- frontend/backend
- SSR/CSR
- devtools

**Guided practical work:** Serve static HTML and a tiny native API; trace network panel and cache.

**Troubleshooting / independent exercise:** Distinguish browser cache from server response failures.

**Mastery gate / active recall:** Explain browser request lifecycle including conditional use of DNS and reused connections.


### W02 — HTTP semantics and HTTP/1.1

**Prerequisites:** W01, N04  
**Track:** core

**Theory objectives:**
- Methods
- safe/idempotent operations
- status codes
- headers/body
- MIME
- compression
- Content-Length/chunked framing
- persistent connections
- caching/ETag
- redirects
- cookies
- sessions
- streaming/range requests

**Guided practical work:** Write a small toy HTTP server using sockets, send raw requests and compare curl verbose output.

**Troubleshooting / independent exercise:** Find malformed framing, redirect loop and bad cache behavior.

**Mastery gate / active recall:** Explain 401 vs 403, 502 vs 504, safe retries and request/response framing.


### W03 — Cryptography fundamentals

**Prerequisites:** F01, F06  
**Track:** core

**Theory objectives:**
- Encoding/Base64 vs hashing vs encryption
- password KDF/salt
- HMAC
- AEAD
- AES/ChaCha20
- RSA/ECC
- DH/ECDHE
- signatures
- CSPRNG
- HKDF
- forward secrecy
- key rotation
- GnuPG
- post-quantum awareness

**Guided practical work:** Use established crypto tools/libraries to hash, sign and verify lab data; compare symmetric/asymmetric use cases.

**Troubleshooting / independent exercise:** Detect changed signature input or wrong key; never invent crypto algorithms.

**Mastery gate / active recall:** Explain why JWT encoding is not secrecy and why encryption alone need not authenticate.


### W04 — PKI and certificate lifecycle

**Prerequisites:** W03, N06  
**Track:** core

**Theory objectives:**
- X.509 fields/extensions
- SAN
- CA hierarchy
- root/intermediate trust
- PEM/DER/PKCS
- CSR
- certificate chains
- revocation CRL/OCSP
- certificate transparency
- ACME/certbot
- CFSSL awareness
- trust stores
- SSH CA comparison

**Guided practical work:** Create offline lab root and intermediate, issue server/client certificates, verify chains; use local ACME simulation if available.

**Troubleshooting / independent exercise:** Fix missing intermediate, SAN mismatch, expired cert and untrusted root.

**Mastery gate / active recall:** Explain what a certificate proves, why private key stays secret and why trusting a CA matters.


### W05 — TLS, HTTPS and mutual TLS

**Prerequisites:** W02, W04, N04  
**Track:** core

**Theory objectives:**
- SSL obsolete
- TLS 1.2/1.3
- full handshake
- records
- certificate verification
- ephemeral key exchange
- cipher suites
- SNI
- ALPN
- resumption
- 0-RTT replay
- mTLS
- HSTS
- termination/passthrough/re-encryption
- OCSP stapling

**Guided practical work:** Configure native NGINX/Apache HTTPS and mTLS; inspect with openssl s_client, curl and Wireshark; compare certificate validation.

**Troubleshooting / independent exercise:** Resolve wrong SNI, protocol mismatch, expired cert and incorrect trust; never disable verification as permanent fix.

**Mastery gate / active recall:** Draw TLS 1.3 full handshake and explain what is encrypted after ServerHello and how HTTPS relates to HTTP.


### W06 — HTTP/2, HTTP/3 and performance

**Prerequisites:** W05, N05  
**Track:** core

**Theory objectives:**
- Binary frames
- streams
- HPACK/QPACK
- multiplexing
- flow control
- TCP HOL
- QUIC stream isolation
- ALPN
- connection coalescing
- compression
- browser waterfalls

**Guided practical work:** Configure supported local HTTP versions; use curl -V to verify client features; benchmark with fixed RTT/loss.

**Troubleshooting / independent exercise:** Diagnose missing HTTP/2/3 negotiation, fall back safely.

**Mastery gate / active recall:** Compare stacks and explain why HTTP/3 is not simply HTTP sent unreliably over UDP.


### W07 — Authentication, authorization and identity

**Prerequisites:** W03, W05  
**Track:** core

**Theory objectives:**
- Basic auth
- API keys
- cookies/sessions
- bearer vs proof-of-possession
- opaque tokens/introspection
- JWT/JWS/JWE
- iss/aud/exp validation
- JWKS
- OAuth authorization code/PKCE/client credentials
- OIDC ID vs access token
- SAML
- RBAC/ABAC
- SSO
- MFA

**Guided practical work:** Use a native identity provider or mock OIDC issuer; integrate two local clients; inspect tokens and enforce role access.

**Troubleshooting / independent exercise:** Diagnose 401 vs 403, expired token, wrong audience, failed redirect and key rotation.

**Mastery gate / active recall:** Explain OAuth vs OIDC, opaque vs JWT, and why decoding a token is not validation.


### W08 — APIs and service communication

**Prerequisites:** W02, W07, F06  
**Track:** core

**Theory objectives:**
- REST
- JSON/XML
- OpenAPI
- API versioning
- pagination
- idempotency keys
- RPC/gRPC/Protobuf
- WebSockets/SSE
- long polling
- webhooks
- GraphQL awareness
- rate limits
- Unix domain sockets
- async I/O and connection pools

**Guided practical work:** Build a native REST API and gRPC endpoint; stream messages and test timeout/idempotency behavior.

**Troubleshooting / independent exercise:** Debug incompatible schema, retry duplication or stream termination.

**Mastery gate / active recall:** Choose protocol based on semantics and operational constraints.


### W09 — Reverse proxies and load balancing

**Prerequisites:** W05, W06, W08  
**Track:** core

**Theory objectives:**
- Forward/reverse proxy
- L4/L7
- NGINX/HAProxy/Envoy
- upstream health
- RR/least connections/hash
- sticky sessions
- path/host routing
- buffering
- retries
- timeouts
- PROXY protocol
- trusted Forwarded headers
- CDN/WAF
- API gateway/service mesh distinctions

**Guided practical work:** Load balance three native backend processes with HTTPS; measure failover and inspect both socket legs.

**Troubleshooting / independent exercise:** Diagnose 502/503/504, bad forwarded headers and misconfigured upstream TLS.

**Mastery gate / active recall:** Explain TLS termination boundaries and why a Service, proxy and API gateway are not interchangeable.


### W10 — Defensive web security and request capstone

**Prerequisites:** W07, W09  
**Track:** core

**Theory objectives:**
- Same-origin/CORS
- CSRF
- XSS
- SQL injection
- SSRF
- session fixation
- cookie flags
- CSP
- request smuggling awareness
- rate limiting
- DDoS concepts
- OWASP
- zero trust
- secret management

**Guided practical work:** Trace a browser request end-to-end to a native FastAPI app and database; fix insecure cookies and CORS in toy app.

**Troubleshooting / independent exercise:** Given safe synthetic traces, diagnose DNS, TCP, TLS, HTTP and auth failures independently.

**Mastery gate / active recall:** Produce a layered timeline from URL parsing to rendering; justify where security controls operate.


## Stage A — Advanced Linux, network services and LPIC-3

**Estimated effort:** 290 h. Complete Linux-only core before Docker. The Docker and orchestration portions of LPIC-305 are intentionally deferred to later stages; certification coverage is completed across stages.

Reference families: [LPI-2](https://www.lpi.org/our-certifications/exam-201-202-objectives/), [LPI-300](https://www.lpi.org/our-certifications/exam-300-objectives/), [LPI-303](https://www.lpi.org/our-certifications/exam-303-objectives/), [LPI-305](https://www.lpi.org/our-certifications/exam-305-objectives/), [LPI-306](https://www.lpi.org/our-certifications/exam-306-objectives/), [Linux kernel](https://docs.kernel.org/), [Samba](https://wiki.samba.org/), [FreeIPA](https://www.freeipa.org/), [Libvirt](https://libvirt.org/), [Ceph](https://docs.ceph.com/), [Performance](https://www.brendangregg.com/)


### A01 — Linux network services

**Prerequisites:** N06, W09, L13  
**Track:** core

**Theory objectives:**
- BIND primary/secondary
- forwarders
- DNSSEC preview
- DHCP server/relay
- Apache vhosts/mod_ssl/auth
- NGINX
- Squid
- FTP active/passive vs SFTP
- vsftpd/Pure-FTPd
- NFS exports v3/v4
- rpcbind
- automount
- BIND chroot awareness
- TSIG
- DHCP reservations
- NIS awareness
- PAM-based FTP restrictions
- OpenSSH client/server configuration and forwarding
- TCP wrapper legacy

**Guided practical work:** Configure native internal DNS, web services, file sharing, forward proxy and DHCP on isolated network.

**Troubleshooting / independent exercise:** Investigate failed NFS mount, DNS transfer and proxy authentication.

**Mastery gate / active recall:** Demonstrate service configuration, validation and least privilege; compare legacy FTP and secure alternatives.


### A02 — Mail infrastructure and interoperability

**Prerequisites:** A01, L12  
**Track:** certification-depth

**Theory objectives:**
- SMTP envelope vs headers
- MTA/MDA/MUA
- Postfix
- Exim/Sendmail awareness
- aliases
- relaying
- queues
- Dovecot IMAP/POP3
- filtering Sieve/procmail
- STARTTLS
- SPF/DKIM/DMARC basics

**Guided practical work:** Operate local-only test mail domain; send/receive and inspect logs/queue; prevent open relay.

**Troubleshooting / independent exercise:** Diagnose deferred queue and failed TLS without sending unsolicited external mail.

**Mastery gate / active recall:** Trace SMTP delivery and distinguish IMAP, POP and SMTP. Lower DevOps priority, retain for LPIC.


### A03 — Linux identity and PAM

**Prerequisites:** L06, W07, A01  
**Track:** core

**Theory objectives:**
- PAM stacks and control flags
- NSS
- password policies
- SSSD
- LDAP directory tree/schema/LDIF
- OpenLDAP slapd
- ACLs
- replication/TLS
- Kerberos realms/TGT/service tickets/keytabs
- FreeIPA
- central identity
- pam_faillock
- pam_mkhomedir
- SSSD cache and overrides
- FreeIPA replica topology
- backup and trust integration

**Guided practical work:** Configure LDAP test users and PAM/NSS on disposable clients; configure Kerberos/FreeIPA where resources allow.

**Troubleshooting / independent exercise:** Use console recovery for faulty PAM and diagnose clock/DNS dependency on Kerberos.

**Mastery gate / active recall:** Explain lookup vs auth vs authorization and how to recover a locked-out client.


### A04 — Samba architecture and shares

**Prerequisites:** A01, A03  
**Track:** certification-depth

**Theory objectives:**
- SMB versions
- smbd/nmbd/winbindd/samba roles
- SMB/CIFS/NetBIOS/MS-RPC ports
- smb.conf
- registry-based configuration
- variables
- security modes
- VFS
- shares/printing
- ACLs
- smbclient
- CIFS mounts
- CTDB awareness
- Windows share quotas
- CIFS credentials
- pam_mount
- remote ACLs
- print drivers and spoolss
- smbget/smbtar

**Guided practical work:** Build standalone Samba shares and test POSIX/Windows permissions; inspect testparm and smbstatus.

**Troubleshooting / independent exercise:** Resolve wrong share permissions, configuration and name resolution.

**Mastery gate / active recall:** Explain effective share and filesystem ACLs and distinguish SMB server from domain controller.


### A05 — Samba Active Directory and clients

**Prerequisites:** A04, A03  
**Track:** certification-depth

**Theory objectives:**
- AD forest/domain/sites/trusts
- DNS/Kerberos/LDAP/NTP
- domain provisioning
- DC add/demote
- replication
- FSMO
- global catalog
- functional levels
- SYSVOL
- GPO
- RSAT
- Winbind/idmap
- domain member
- Linux/Windows clients
- roaming profiles
- NT4 legacy
- Windows logon scripts
- profile folder redirection
- remote desktop
- group policies
- AD authentication audit

**Guided practical work:** Provision lab domain, join Linux client and optional Windows VM, map groups, manage GPO and shares.

**Troubleshooting / independent exercise:** Diagnose replication, ID mapping or DNS/time failures.

**Mastery gate / active recall:** Explain DC vs member server and restore client authentication using evidence.


### A06 — Samba maintenance, recovery and advanced integration

**Prerequisites:** A05, L09  
**Track:** certification-depth

**Theory objectives:**
- TDB/LDB databases
- smbcontrol
- pdbedit
- tdbbackup/tdbtool
- ldbsearch/LDIF
- samba-tool dbcheck
- domain backup/restore
- renamed clone
- VM generation ID
- LDAP recycle bin
- rpcclient
- CTDB overview
- NFS Kerberos
- AD integration

**Guided practical work:** Back up domain, restore to isolated network and verify test identities; investigate cloned lab TDB data.

**Troubleshooting / independent exercise:** Find corruption in disposable copy and recover without overwriting live database.

**Mastery gate / active recall:** Demonstrate tested domain recovery and explain why blind DC snapshots can be risky.


### A07 — Host hardening and privilege boundaries

**Prerequisites:** A03, W04, L10  
**Track:** core

**Theory objectives:**
- DAC/MAC/RBAC
- real/effective UID
- capabilities
- ASLR/NX
- Spectre/Meltdown mitigations
- bootloader security
- USBGuard
- polkit
- chroot
- systemd sandboxing
- SSH host/user CA
- hardening
- sysctl
- CIS/OpenSCAP
- patching

**Guided practical work:** Harden a native service using dedicated identity, capability restrictions, read-only paths and SSH config validation.

**Troubleshooting / independent exercise:** Fix service denial by examining privilege boundary instead of running as root.

**Mastery gate / active recall:** Demonstrate least privilege and explain why chroot alone is not a robust sandbox.


### A08 — Mandatory access control and syscall filters

**Prerequisites:** A07, F07  
**Track:** core

**Theory objectives:**
- LSM
- SELinux types/contexts/booleans/policy modes
- AppArmor profiles
- seccomp allow/deny and audit
- policy lifecycle
- file labeling
- process transitions

**Guided practical work:** On suitable distributions enforce SELinux/AppArmor for toy service; run a bounded syscall filter experiment.

**Troubleshooting / independent exercise:** Diagnose denial from audit and fix label/profile instead of disabling protection.

**Mastery gate / active recall:** Distinguish Unix permissions, MAC, capabilities and seccomp with one concrete example each.


### A09 — Advanced cryptography and network security

**Prerequisites:** W04, W05, N07, A07  
**Track:** core

**Theory objectives:**
- DNSSEC KSK/ZSK
- DS/DNSKEY/RRSIG/NSEC/NSEC3
- key rollover
- DANE/TLSA
- TSIG
- CAA
- DoH/DoT
- GnuPG
- LUKS1/2
- eCryptfs legacy
- Clevis/Tang/TPM
- SSH certs
- VPN IPsec/OpenVPN/WireGuard
- RADIUS
- wireless WPA/802.1X
- rogue DHCP/RA defenses
- strongSwan
- IKEv2
- L2TP awareness
- DMZ architecture
- ebtables and conntrackd awareness

**Guided practical work:** Sign and validate local DNS zone; test rollover; unlock disposable encrypted disk; configure lab VPN or RADIUS.

**Troubleshooting / independent exercise:** Diagnose DNSSEC validation and broken key/clock dependencies.

**Mastery gate / active recall:** Explain signing vs encryption, DNSSEC vs encrypted DNS, and key escrow/recovery risk.


### A10 — Audit, detection and incident response

**Prerequisites:** A07, A08, A09  
**Track:** core

**Theory objectives:**
- auditd rules/logs
- ausearch/aureport
- AIDE
- package integrity
- rootkit awareness
- Snort/Suricata
- authorized Nmap/OpenVAS scans
- log correlation
- threat modeling
- forensics
- containment
- credential rotation
- ntop
- Snort rule updates
- OpenVAS feed management and NASL awareness
- defensive vulnerability categories
- ethical testing phases
- authorized NSE scanning
- Metasploit architecture awareness and honeypots

**Guided practical work:** Audit changes to a lab file; create integrity baseline; detect synthetic suspicious traffic in isolated network; write incident report.

**Troubleshooting / independent exercise:** Investigate unexpected modification from evidence, contain and restore clean copy.

**Mastery gate / active recall:** Describe evidence preservation, difference between detection and prevention, and safe remediation.


### A11 — CPU and memory performance engineering

**Prerequisites:** F08, F09, L10  
**Track:** core

**Theory objectives:**
- Linux scheduling CFS/EEVDF version differences
- affinity
- NUMA
- load average
- iowait
- run queues
- RSS/PSS/VSZ
- page cache
- slab
- huge pages
- reclaim
- swap
- overcommit
- OOM
- PSI
- vmstat/sar/pidstat/perf

**Guided practical work:** Benchmark CPU/memory in VM; observe page cache, faults and pressure; compare limits and usage.

**Troubleshooting / independent exercise:** Diagnose high load with low CPU, memory leak and global OOM from logs.

**Mastery gate / active recall:** Explain load vs utilization and free vs available memory with evidence.


### A12 — Storage and network performance

**Prerequisites:** L09, N10, A11  
**Track:** core

**Theory objectives:**
- I/O queues
- latency percentiles
- iostat
- iotop
- fio
- block trace
- TCP metrics
- socket limits
- capacity planning
- USE/RED
- workload baselines
- saturation
- Little's law basics

**Guided practical work:** Measure bounded storage and network workload; graph throughput and latency; inspect open file handles.

**Troubleshooting / independent exercise:** Find bottleneck from injected slow disk or network; diagnose full disk after unlink.

**Mastery gate / active recall:** Explain why high utilization alone does not establish bottleneck and derive capacity estimate.


### A13 — Tracing, profiling and observability

**Prerequisites:** A11, A12  
**Track:** core

**Theory objectives:**
- strace
- lsof
- perf
- ftrace
- kprobes/uprobes/tracepoints
- BCC/bpftrace
- eBPF maps/verifier
- flame graphs
- GDB
- core dumps
- kdump
- Node Exporter
- metrics/logs/traces
- alert baselines

**Guided practical work:** Profile native API, identify hot function or blocked syscall; collect metrics and correlate logs.

**Troubleshooting / independent exercise:** Diagnose an unknown slow request using evidence; use prerecorded traces if BPF unavailable.

**Mastery gate / active recall:** Present hypothesis, observations, fix, rollback and measured validation.


### A14 — Virtualization and hypervisors

**Prerequisites:** F02, F03, L10, N08  
**Track:** core

**Theory objectives:**
- Type 1/2
- HVM/PV
- VT-x/AMD-V
- nested paging
- vCPU
- VirtIO
- KVM/QEMU
- Xen Dom0/DomU/xl
- XAPI/XenStore awareness
- libvirt
- Proxmox/oVirt/VirtualBox
- P2V/V2V
- live migration
- IOMMU

**Guided practical work:** Provision KVM VM using QEMU and libvirt; inspect network/storage pools, snapshot and clone; run Xen on separate supported host or analyze recorded lab.

**Troubleshooting / independent exercise:** Repair failed VM boot or networking; explain migration failure.

**Mastery gate / active recall:** Compare emulation vs virtualization and guest vs host memory/scheduling.


### A15 — VM image and cloud provisioning

**Prerequisites:** A14, L13  
**Track:** core

**Theory objectives:**
- raw/qcow2/VMDK
- backing files
- qemu-img
- libguestfs/guestfish
- virt-resize/sysprep/p2v/v2v awareness
- OVF
- cloud-init
- Packer
- Vagrant
- Terraform/OpenTofu
- cloud service models
- OpenStack awareness
- Packer builders and templates
- Vagrant boxes and Vagrantfile
- synced folders and provisioners
- cloud-init config drive
- cloud storage resize
- CloudStack/Eucalyptus/OpenNebula awareness

**Guided practical work:** Build reproducible cloud-init VM image, inspect it offline, clone with unique identity and provision via IaC.

**Troubleshooting / independent exercise:** Diagnose stale machine ID or backing image dependency.

**Mastery gate / active recall:** Explain golden image vs configuration management and verify repeatable provisioning.


### A16 — Linux isolation and resource control

**Prerequisites:** A07, A08, A11, N08  
**Track:** core

**Theory objectives:**
- PID/mount/net/user/UTS/IPC/cgroup/time namespaces
- unshare/nsenter/lsns
- chroot/pivot_root
- mount propagation
- cgroups v1/v2
- CPU weight/quota
- memory.high/max/events
- pids and io controllers
- delegation
- rootless UID mapping
- OverlayFS copy-up/whiteouts

**Guided practical work:** Create namespace-isolated process, veth network, disposable OverlayFS and bounded systemd cgroup; inspect /proc and /sys/fs/cgroup.

**Troubleshooting / independent exercise:** Diagnose cgroup OOM, namespace visibility and mount propagation problem.

**Mastery gate / active recall:** Build a minimal container-like lab without Docker and explain why this is not a secure production runtime.


### A17 — Distributed systems for Linux clustering

**Prerequisites:** N09, W08, L09  
**Track:** core

**Theory objectives:**
- Partial failure
- synchronous/asynchronous RPC
- message queues
- transactions/ACID
- replication
- leader/follower
- quorum
- consensus/Raft
- CAP nuance
- consistency
- partitions
- fencing
- leases
- retries/backoff/jitter
- circuit breakers
- backpressure
- SLI/SLO/SLA/RPO/RTO

**Guided practical work:** Run three small native processes or etcd lab; observe majority behavior during isolated partition; use a local database transaction demo.

**Troubleshooting / independent exercise:** Explain why two independently writable partitions risk divergence.

**Mastery gate / active recall:** Distinguish replication, quorum, consensus and backup; design a failure policy before changing cluster settings.


### A18 — High availability and load-balanced clusters

**Prerequisites:** A17, W09, N09  
**Track:** core

**Theory objectives:**
- Active/active/passive
- shared-nothing/shared-disk
- LVS/IPVS NAT/direct routing/tunnel
- keepalived/VRRP
- ldirectord
- HAProxy
- MTBF/MTTR
- session state
- Pacemaker/Corosync
- resource agents
- constraints
- groups/clones
- pcs/crmsh
- quorum
- STONITH/SBD

**Guided practical work:** Build two load balancers and backend nodes; build a small Pacemaker lab with safe virtual fencing; measure failover.

**Troubleshooting / independent exercise:** Diagnose VIP loss, failed resource and quorum loss without disabling fencing.

**Mastery gate / active recall:** Draw safe failover and explain how fencing prevents concurrent writers.


### A19 — Advanced and clustered storage

**Prerequisites:** A17, L09, A18  
**Track:** core

**Theory objectives:**
- SAN/Fibre Channel
- iSCSI initiator/target
- multipath
- DLM
- clustered LVM
- GFS2/OCFS2
- DRBD protocols A/B/C
- quorum and split brain
- LINSTOR
- RAID recovery
- shared vs replicated storage

**Guided practical work:** Use spare VM disks for iSCSI and DRBD; inspect device path and replication; test recovery under safe fencing.

**Troubleshooting / independent exercise:** Diagnose replica lag or multipath failure; do not force writes to inconsistent replicas.

**Mastery gate / active recall:** Explain block-level replication vs shared filesystem locking and demonstrate verified recovery.


### A20 — Distributed storage and operational resilience

**Prerequisites:** A19, A13  
**Track:** core

**Theory objectives:**
- GlusterFS bricks/volumes/replication/heal
- Ceph RADOS
- MON/MGR/OSD/MDS
- PGs
- CRUSH
- BlueStore
- RBD/CephFS/RGW
- replication/erasure coding
- recovery/rebalancing
- cluster capacity
- failure domains
- UPS/Monit
- disaster recovery
- legacy Ceph FileStore and ceph-deploy awareness
- supported cephadm workflow
- Ceph updates and CRUSH changes
- SMART daemon
- apcupsd

**Guided practical work:** Use a dedicated multi-VM storage lab when resources permit; test a disk/node failure and restore data; otherwise use explicit trace exercise before real lab.

**Troubleshooting / independent exercise:** Investigate degraded or undersized placement groups and recovery impact from safe simulated evidence.

**Mastery gate / active recall:** Explain consistency, data placement and failure tradeoffs; demonstrate restore, not just replication.


### A21 — Linux graduation project

**Prerequisites:** A01, A02, A06, A10, A13, A15, A16, A18, A20  
**Track:** capstone

**Theory objectives:**
- Native service lifecycle
- networking
- DNS
- PKI
- auth
- storage
- backup
- metrics
- IaC
- incident response
- service availability

**Guided practical work:** Deploy the continuing app natively using systemd, reverse proxy, database, dedicated identities, firewall, TLS, backups and metrics. Separately build a minimal container-like environment with kernel primitives.

**Troubleshooting / independent exercise:** Blind fault set: broken DNS, blocked forwarding, disk full, service restart, permission denial, TLS trust, OOM, replica failover.

**Mastery gate / active recall:** Recover independently, explain layers, produce runbook and RCA; complete Linux gate before Docker.


## Stage D — Docker engineering and OCI image delivery

**Estimated effort:** 180 h. All Linux modules required on core path. Use Docker Engine on Linux; distinguish Desktop VM behavior. LPIC-305 Docker objectives are completed here.

Reference families: [Docker Learn](https://docs.docker.com/learn/content/), [Docker Engine](https://docs.docker.com/engine/), [Docker Build](https://docs.docker.com/build/), [Docker Compose](https://docs.docker.com/compose/), [OCI specs](https://opencontainers.org/), [LPI-305](https://www.lpi.org/our-certifications/exam-305-objectives/)


### D01 — Docker architecture and first container

**Prerequisites:** A21  
**Track:** core

**Theory objectives:**
- Client/REST API
- dockerd
- Unix socket
- containerd
- shim
- OCI runtime
- image vs container
- host kernel
- Engine installation/systemd
- Desktop vs Engine
- Docker contexts
- daemon.json
- Engine data root
- daemon logging and socket configuration

**Guided practical work:** Run the continuing application as a container; inspect host PID, namespaces, cgroup and runtime processes; compare to A16.

**Troubleshooting / independent exercise:** Diagnose daemon unavailable vs permission denied vs failed application process.

**Mastery gate / active recall:** Trace docker run from CLI through runtime to kernel; explain why Kubernetes need not run Docker Engine.


### D02 — OCI images and Dockerfiles

**Prerequisites:** D01, L05, F07  
**Track:** core

**Theory objectives:**
- Image manifests/indexes/config/layers
- registry/repository/tag/digest
- base images
- build context/.dockerignore
- FROM/RUN/COPY/ADD/WORKDIR/USER/ARG/ENV/ENTRYPOINT/CMD/EXPOSE
- shell vs exec
- metadata and history

**Guided practical work:** Build the same app with slim, Alpine and suitable distroless base; inspect layers and runtime dependencies; compare architecture.

**Troubleshooting / independent exercise:** Diagnose missing loader, executable permission or incorrect entrypoint.

**Mastery gate / active recall:** Explain EXPOSE vs publishing, tag mutability and why host architecture matters.


### D03 — BuildKit and efficient builds

**Prerequisites:** D02, L04  
**Track:** core

**Theory objectives:**
- BuildKit solver/DAG
- Buildx drivers/builders
- multi-stage
- cache invalidation
- cache mounts/export
- secret/SSH mounts
- build contexts
- multi-platform and emulation
- reproducibility
- build policy

**Guided practical work:** Optimize inefficient build; compare cold/warm builds; test cache changes; build amd64/arm64 where supported; keep synthetic secrets out of layers.

**Troubleshooting / independent exercise:** Find accidentally invalidated cache or credential leakage in toy image metadata; rotate synthetic credential.

**Mastery gate / active recall:** Explain why build args are not a safe secret store, prove final image excludes build tools.


### D04 — Lifecycle, PID 1 and debugging

**Prerequisites:** D02, L07, F08  
**Track:** core

**Theory objectives:**
- Create/start/stop/kill/pause/remove
- exit codes
- signal forwarding
- zombie reaping
- init
- TTY
- env
- restart policies
- HEALTHCHECK
- inspect/events/logs
- exec vs attach
- distroless debugging
- logging drivers
- rotation
- event filters

**Guided practical work:** Compare shell and exec form, observe SIGTERM, use init where justified and inspect host process; debug shell-less image safely.

**Troubleshooting / independent exercise:** Fix stop timeout, crash loop and failing health check; distinguish unhealthy from restart policy.

**Mastery gate / active recall:** Explain why HEALTHCHECK alone does not restart a standalone container and demonstrate graceful shutdown.


### D05 — Container storage

**Prerequisites:** D01, D02, L08, L09, A16  
**Track:** core

**Theory objectives:**
- Image store vs writable snapshot
- OverlayFS
- classic storage drivers vs containerd snapshotters
- volumes
- anonymous/named
- bind
- tmpfs
- mount propagation
- ownership
- SELinux labels
- disk usage
- backup/restore

**Guided practical work:** Run database on writable layer then volume and bind; recreate container, verify data persistence and restore; inspect copy-up.

**Troubleshooting / independent exercise:** Recover incorrect UID or full image filesystem without deleting unrelated volumes.

**Mastery gate / active recall:** Explain what survives container removal and why volume backup consistency matters.


### D06 — Docker networking

**Prerequisites:** D01, N07, N08, N10  
**Track:** core

**Theory objectives:**
- Bridge/user-defined/default
- host/none
- overlay
- macvlan/ipvlan
- IPAM
- embedded DNS
- network aliases
- port publishing
- NAT/firewall backend/version
- IPv6
- isolation
- MTU
- routing

**Guided practical work:** Connect app/db with isolated networks, trace veth and bridge, capture port forwarding, inspect DNS and host rules.

**Troubleshooting / independent exercise:** Diagnose overlap, wrong bind address, DNS alias, blocked forwarding and MTU.

**Mastery gate / active recall:** Draw packet path for published port and container-to-container; distinguish localhost inside container from host.


### D07 — Resources and container performance

**Prerequisites:** D04, A11, A12, A16  
**Track:** core

**Theory objectives:**
- CPU shares/weight/quota/cpuset
- memory limits/reservation
- swap
- OOM
- pids
- ulimit
- I/O constraints
- docker stats vs cgroup counters
- resource sizing
- host profiling

**Guided practical work:** Run bounded CPU/memory workload; map container PID to cgroup, observe throttling and OOM; compare metrics.

**Troubleshooting / independent exercise:** Distinguish CPU contention, quota throttling and memory limit vs host OOM.

**Mastery gate / active recall:** Explain why free host memory does not prevent cgroup OOM and derive evidence.


### D08 — Container security and hardening

**Prerequisites:** D05, D06, A07, A08  
**Track:** core

**Theory objectives:**
- Rootless Engine
- userns remap
- UID mapping
- privileged mode
- capabilities
- seccomp
- SELinux/AppArmor
- read-only rootfs
- daemon socket/TLS
- registry CA
- trusted base
- secret injection
- host attack surface

**Guided practical work:** Run app nonroot with minimal capabilities, restricted filesystem and security profiles; verify daemon access restricted.

**Troubleshooting / independent exercise:** Diagnose denied bind or syscall without broad privileges; repair local trust store.

**Mastery gate / active recall:** Explain rootless vs nonroot container and why Docker socket access is highly privileged.


### D09 — Compose and multi-container applications

**Prerequisites:** D04, D05, D06, D08  
**Track:** core

**Theory objectives:**
- Compose project/service
- networks/volumes
- env interpolation/precedence
- configs/secrets
- depends_on and health conditions
- profiles
- overrides
- scaling
- development vs production
- restart/updates

**Guided practical work:** Migrate continuing app and PostgreSQL/Redis/proxy to Compose; verify startup, persistence and isolation.

**Troubleshooting / independent exercise:** Inject dependency failure, wrong env precedence and database DNS issue.

**Mastery gate / active recall:** Explain Compose startup dependencies vs continuous orchestration; rebuild stack reproducibly.


### D10 — Registries and distribution

**Prerequisites:** D02, D08, W05, W07  
**Track:** core

**Theory objectives:**
- OCI Distribution API
- push/pull blobs/manifests
- content addressing
- auth challenges and bearer tokens
- private CA
- credential helpers
- mirrors
- Harbor/Docker Hub
- retention/GC
- immutable tags and digest pinning
- air-gapped transfer

**Guided practical work:** Push/pull same image by digest from private local registry; trace auth with redacted headers; verify CA and retention plan.

**Troubleshooting / independent exercise:** Diagnose unauthorized vs forbidden, unknown CA and missing manifest/architecture.

**Mastery gate / active recall:** Explain image pull sequence and difference between deletion, retention and garbage collection.


### D11 — Supply chain security and CI/CD

**Prerequisites:** D03, D10, A10  
**Track:** core

**Theory objectives:**
- SBOM SPDX/CycloneDX
- CVEs and reachability
- Trivy/Scout
- hardened/distroless bases
- VEX
- provenance/attestations
- Cosign signatures
- keyless identity
- digest verification
- policy
- CI cache and promotion
- Jenkins/GitLab CI examples

**Guided practical work:** Build once, test, scan, generate SBOM/provenance, sign by digest and promote same artifact through environments.

**Troubleshooting / independent exercise:** Reject untrusted image or fake tag change; remediate one vulnerable dependency and re-scan.

**Mastery gate / active recall:** Explain signature vs attestation vs vulnerability scan; demonstrate integrity verification and no secret in logs/layers.


### D12 — Multi-host orchestration and system containers

**Prerequisites:** D09, A14, A17  
**Track:** certification-depth

**Theory objectives:**
- Docker Swarm managers/workers
- Raft
- services/tasks
- overlay/routing mesh
- rolling updates/secrets
- LXC/LXD or Incus system containers
- systemd-nspawn awareness
- LPIC-305 provisioning context
- OpenShift
- Rancher and historical DC/OS awareness; LXC/LXD profiles
- images
- networks
- snapshots and storage pools

**Guided practical work:** Use small Swarm lab to observe service update/failover; compare LXC-style OS container to application container.

**Troubleshooting / independent exercise:** Diagnose manager quorum loss in isolated lab; do not force new cluster on live data.

**Mastery gate / active recall:** Explain application vs system container and why Swarm and Kubernetes differ. Legacy/specialized but retained.


### D13 — Docker graduation project

**Prerequisites:** D07, D09, D10, D11, D12  
**Track:** capstone

**Theory objectives:**
- Integrate image engineering
- native Linux mapping
- secure runtime
- CI
- registry
- persistent storage
- TLS
- monitoring and recovery

**Guided practical work:** Deploy same app via Compose; run functional, load and security checks, restore backup, verify images by digest and track logs/metrics.

**Troubleshooting / independent exercise:** Blind incidents: build cache, wrong architecture, OOM, wrong volume owner, registry auth, DNS and TLS.

**Mastery gate / active recall:** Trace request and container creation to Linux subsystems; explain limits of single-host orchestration.


## Stage R — Container runtime internals and Kubernetes interface foundations

**Estimated effort:** 55 h. Docker core gate before runtime deep dive. These modules prepare for Kubernetes without requiring an orchestrator yet.

Reference families: [OCI specs](https://opencontainers.org/), [containerd](https://containerd.io/), [CNI](https://www.cni.dev/), [CSI](https://github.com/container-storage-interface/spec), [Linux kernel](https://docs.kernel.org/)


### R01 — OCI runtime and image specification

**Prerequisites:** D13  
**Track:** core

**Theory objectives:**
- OCI runtime bundle/config.json/rootfs
- lifecycle create/start/kill/delete
- namespaces/cgroups/mounts
- capabilities/seccomp
- image indexes/manifests/digests
- Distribution spec
- runc/crun

**Guided practical work:** Launch a bounded lab workload with runc using validated bundle; inspect namespace and cgroup; compare Docker's generated behavior.

**Troubleshooting / independent exercise:** Diagnose invalid bundle, wrong rootfs and runtime permissions.

**Mastery gate / active recall:** Explain image spec vs runtime spec and which component actually invokes Linux isolation primitives.


### R02 — containerd and snapshotters

**Prerequisites:** R01  
**Track:** core

**Theory objectives:**
- gRPC API
- namespace vs Linux namespace
- content store
- image metadata
- unpack
- snapshots
- leases/GC
- container vs task
- shim v2
- runtime handlers
- ctr vs nerdctl
- rootless awareness

**Guided practical work:** Use standalone containerd/nerdctl/ctr in lab; inspect images, snapshots, tasks and shim lifetime.

**Troubleshooting / independent exercise:** Diagnose pull vs unpack vs task creation errors; inspect service logs.

**Mastery gate / active recall:** Trace pull and task creation; explain why ctr is a low-level debugging CLI, not a Docker-compatible interface.


### R03 — CRI, Pod sandbox, CNI and CSI contracts

**Prerequisites:** R02, N08, L09  
**Track:** core

**Theory objectives:**
- CRI gRPC runtime/image services
- sandbox
- pause/infra process where applicable
- crictl
- CRI-O
- CNI ADD/DEL/CHECK and IPAM
- CSI controller/node services
- runtime handlers
- Kata/gVisor
- isolation tradeoffs

**Guided practical work:** Use crictl against configured lab CRI endpoint; create sandbox only with supported lab networking; examine sample CNI config and CSI call trace.

**Troubleshooting / independent exercise:** Diagnose CRI socket mismatch and failed sandbox network setup.

**Mastery gate / active recall:** Distinguish OCI, CRI, CNI and CSI and identify which component owns each step.


## Stage S — Distributed application systems and reliability

**Estimated effort:** 70 h. Extend A17 before Kubernetes. Small native or already-mastered Docker labs are acceptable; use local synthetic data.

Reference families: [etcd](https://etcd.io/docs/), [SRE books](https://sre.google/books/)


### S01 — Application architecture and data fundamentals

**Prerequisites:** A17, D13, W08  
**Track:** core

**Theory objectives:**
- Monolith vs microservices
- stateful/stateless
- SQL transactions/isolation
- indexes
- connection pools
- Redis cache patterns/TTL/invalidation
- async queues
- delivery semantics
- outbox
- idempotent consumers

**Guided practical work:** Extend continuing app with cache and worker; measure query plan and pool saturation; demonstrate duplicate message handling.

**Troubleshooting / independent exercise:** Diagnose stale cache and retry duplicate side effects.

**Mastery gate / active recall:** Explain where state lives and why horizontal scaling does not automatically scale a database.


### S02 — Replication, consensus and distributed failure

**Prerequisites:** S01, A17  
**Track:** core

**Theory objectives:**
- Leader election
- majority/quorum
- Raft log/terms
- strong/eventual consistency
- linearizability
- CAP/PACELC awareness
- leases and clock assumptions
- fencing
- partitions
- sharding
- failure detection

**Guided practical work:** Run three-member disposable etcd cluster; observe writes under majority/minority partition; backup and restore separately.

**Troubleshooting / independent exercise:** Analyze loss of quorum vs slow quorum and avoid unsafe recovery.

**Mastery gate / active recall:** Explain consensus vs replication and safety vs liveness using a concrete trace.


### S03 — Reliability, scalability and feedback loops

**Prerequisites:** S02, A13  
**Track:** core

**Theory objectives:**
- Timeout budgets
- retries/backoff/jitter
- circuit breakers
- backpressure
- load shedding
- queues
- SLI/SLO/error budget
- RPO/RTO
- failure domains
- desired vs observed state
- idempotent reconciliation
- eventual convergence
- telemetry context

**Guided practical work:** Write tiny reconciliation loop and inject transient failure; load-test app with bounded concurrency; measure latency percentiles and recovery.

**Troubleshooting / independent exercise:** Diagnose retry storm or oscillating controller using metrics.

**Mastery gate / active recall:** Design stable reconciliation and explain why retries can amplify incidents.


## Stage K — Kubernetes engineering

**Estimated effort:** 360 h. Master Linux, Docker and runtime core first. Use version-pinned kubeadm/containerd lab and official docs for installed version. Feature-gated APIs belong in separate version-aware lessons.

Reference families: [Kubernetes Concepts](https://kubernetes.io/docs/concepts/), [Kubernetes Tasks](https://kubernetes.io/docs/tasks/), [Kubernetes enhancements](https://github.com/kubernetes/enhancements), [Gateway API](https://gateway-api.sigs.k8s.io/), [Cilium](https://docs.cilium.io/), [CSI](https://github.com/container-storage-interface/spec), [Longhorn](https://longhorn.io/docs/), [Prometheus](https://prometheus.io/docs/), [OpenTelemetry](https://opentelemetry.io/docs/)


### K01 — Architecture, cluster bootstrap and lifecycle

**Prerequisites:** R03, S03  
**Track:** core

**Theory objectives:**
- Control plane/nodes
- API server
- etcd
- scheduler
- controller manager
- cloud controller
- kubelet
- kube-proxy or replacement
- leases
- node/control-plane communication
- static Pods
- cgroup v2
- kubeadm
- certificates
- CNI
- cluster DNS
- self-healing

**Guided practical work:** Bootstrap lab cluster, inspect manifests, systemd, CRI, certificates and component logs; trace creation of first Pod.

**Troubleshooting / independent exercise:** Diagnose kubelet NotReady vs API unavailable vs missing CNI.

**Mastery gate / active recall:** Trace kubectl create from API to running process; explain which components watch API rather than direct calls.


### K02 — API, object model and kubectl

**Prerequisites:** K01, W08, W07  
**Track:** core

**Theory objectives:**
- REST
- discovery/OpenAPI
- API group/version/kind/resource
- metadata/spec/status
- labels/selectors
- names/UID
- namespaces
- annotations
- resourceVersion/watch
- generation
- owner references
- finalizers/GC
- storage version
- apply/patch
- field ownership
- dry-run
- kubeconfig

**Guided practical work:** Use kubectl and direct authenticated API; watch object lifecycle, inspect managedFields and conflict; compare client/server apply.

**Troubleshooting / independent exercise:** Resolve selector mismatch, apply conflict and stuck finalizer without blindly removing safeguards.

**Mastery gate / active recall:** Explain optimistic concurrency and why Kubernetes namespace is not Linux namespace.


### K03 — Images, containers and Pods

**Prerequisites:** K02, R03, D04  
**Track:** core

**Theory objectives:**
- Image pull policy/digest
- imagePullSecrets
- env
- runtimeClass
- pod sandbox/network
- shared namespaces
- init/sidecar/ephemeral/static Pods
- hostname
- conditions
- lifecycle hooks
- termination
- probes
- Downward API
- user namespaces
- advanced configuration

**Guided practical work:** Create multi-container Pod, inspect sandbox and host PID, use init and sidecar, test readiness/startup/liveness; debug shell-less image.

**Troubleshooting / independent exercise:** Distinguish ImagePullBackOff, failed init, CrashLoopBackOff, termination and probe failures.

**Mastery gate / active recall:** Explain Pod vs container vs sandbox, restart vs replacement and graceful shutdown.


### K04 — Deployments, replicas and workload controllers

**Prerequisites:** K03, S03  
**Track:** core

**Theory objectives:**
- ReplicaSet
- Deployment rollout strategies
- revision
- rollback
- DaemonSet
- StatefulSet identity/order/storage
- Job/CronJob
- parallelism
- completion
- cleanup TTL
- legacy ReplicationController
- ownership
- PDB

**Guided practical work:** Deploy continuing API via Deployment, worker Job, node DaemonSet and stateful DB lab; observe rollout, failure and rollback.

**Troubleshooting / independent exercise:** Diagnose rollout stuck, job retry and DaemonSet scheduling; test disruption budget.

**Mastery gate / active recall:** Choose controller for each workload and explain PDB limits and controller reconciliation.


### K05 — Configuration and secret distribution

**Prerequisites:** K03, W07  
**Track:** core

**Theory objectives:**
- ConfigMaps
- Secrets
- immutable config
- env vs mounted file updates
- projected volumes
- Downward API
- kubeconfig contexts
- external secret integration
- encryption at rest preview
- rollout checksum strategy

**Guided practical work:** Configure app with env/file projection and secret volume; rotate synthetic credential and observe refresh/restart behavior.

**Troubleshooting / independent exercise:** Diagnose stale env or wrong key and ensure no secret is logged.

**Mastery gate / active recall:** Explain why base64 Secret is not encryption and why subPath mount does not receive ordinary updates.


### K06 — Pod networking and CNI

**Prerequisites:** K01, K03, N08, R03  
**Track:** core

**Theory objectives:**
- Pod network model
- sandbox
- Pod CIDR
- IPAM
- veth
- route/overlay
- cross-node
- CNI plugin lifecycle
- host networking
- MTU
- dual stack
- network plugin options
- cloud routes

**Guided practical work:** Trace same/cross-node Pod traffic using ip, tcpdump and runtime; compare simple CNI model with Cilium on isolated clusters.

**Troubleshooting / independent exercise:** Diagnose failed sandbox, missing route, MTU and overlapping CIDRs.

**Mastery gate / active recall:** Draw exact datapath for chosen CNI and identify implementation-specific details.


### K07 — Services, DNS and Service dataplanes

**Prerequisites:** K06, N06, N07, W09  
**Track:** core

**Theory objectives:**
- ClusterIP/NodePort/LoadBalancer/ExternalName
- headless
- selectors
- EndpointSlices
- readiness
- Service CIDR/ClusterIP allocation
- kube-proxy modes/version support
- alternative eBPF dataplane
- CoreDNS
- ndots/search
- internal/external traffic policy
- topology-aware routing

**Guided practical work:** Create all applicable Service types; inspect endpoints, DNS and rules/BPF state; observe rollout and backend selection.

**Troubleshooting / independent exercise:** Diagnose wrong targetPort, no endpoints, DNS failure and blocked forwarding.

**Mastery gate / active recall:** Trace Service virtual IP to backend and explain why ExternalName is DNS alias, not a forwarding proxy.


### K08 — Ingress, Gateway API and application traffic

**Prerequisites:** K07, W05, W09  
**Track:** core

**Theory objectives:**
- Ingress resource/controller
- GatewayClass/Gateway/HTTPRoute
- listener/route attachment
- cross-namespace reference grants
- host/path rules
- TLS termination/passthrough support
- L4/L7
- cert-manager/ACME
- external LB
- MetalLB awareness
- service mesh fundamentals

**Guided practical work:** Expose same API through Ingress then Gateway API with supported implementation; issue lab cert; compare direct endpoints vs Service forwarding.

**Troubleshooting / independent exercise:** Investigate 404/502/503/504, wrong SNI, route not accepted, missing backend.

**Mastery gate / active recall:** Explain control objects vs dataplane and trace browser-to-Pod HTTPS request.


### K09 — NetworkPolicy, Cilium and advanced networking

**Prerequisites:** K06, K07, K08, N10  
**Track:** core

**Theory objectives:**
- Ingress/egress policy
- default deny
- selectors
- DNS egress
- Cilium architecture
- identity/BPF maps
- Hubble
- kube-proxy replacement
- native vs overlay
- BGP
- encryption
- L7 policy feature conditions
- multi-cluster awareness

**Guided practical work:** Enforce default deny plus required app/DNS flows; inspect Cilium status and Hubble traces; test supported routing mode.

**Troubleshooting / independent exercise:** Diagnose unexpected denied traffic with endpoint identity/policy evidence.

**Mastery gate / active recall:** Compare standard NetworkPolicy guarantees with CNI extensions; explain why unsupported plugins cannot enforce policy.


### K10 — Volumes, PVs and PVCs

**Prerequisites:** K03, L09, D05  
**Track:** core

**Theory objectives:**
- emptyDir/hostPath/configMap/secret/projected
- local ephemeral
- generic ephemeral
- PV/PVC
- StorageClass
- access modes
- reclaim
- binding
- capacity
- expansion
- fsGroup
- mount propagation
- StatefulSet claim templates

**Guided practical work:** Provision PVC with lab driver, inspect PV/PVC and node mount; restart and relocate workload as permitted; compare ephemeral storage.

**Troubleshooting / independent exercise:** Diagnose Pending PVC, ownership, volume node affinity, disk pressure.

**Mastery gate / active recall:** Explain PVC vs actual filesystem and why RWO does not necessarily mean one Pod.


### K11 — CSI and distributed storage

**Prerequisites:** K10, A19, A20, R03  
**Track:** core

**Theory objectives:**
- CSI external provisioner/attacher/resizer/snapshotter
- controller/node calls
- VolumeAttachment
- block/filesystem modes
- snapshots/classes/clones
- populators
- data sources
- VolumeAttributesClass
- capacity and topology
- limits/health
- Longhorn and Rook-Ceph architecture

**Guided practical work:** Deploy selected lab storage backend, trace provision/attach/stage/publish, take snapshot and test restore; use separate resource-heavy cluster if needed.

**Troubleshooting / independent exercise:** Diagnose Multi-Attach, stale attachment, degraded replicas and mount errors without forced data loss.

**Mastery gate / active recall:** Explain control plane storage objects vs node mount and backend data durability; show tested restore.


### K12 — Scheduling, constraints and disruption

**Prerequisites:** K04, K10, A11, S03  
**Track:** core

**Theory objectives:**
- Scheduler queue/filter/score/bind
- requests
- node selectors
- affinity/anti-affinity
- taints/tolerations
- topology spread
- priority/preemption
- scheduling gates
- Pod overhead
- scheduler framework/profiles/multiple schedulers
- bin packing
- PDB and API eviction

**Guided practical work:** Create Pending cases and predict placement; simulate node drain; compare constraints and topology spread.

**Troubleshooting / independent exercise:** Resolve Unschedulable from events without arbitrarily relaxing safety constraints.

**Mastery gate / active recall:** Explain kube scheduler vs Linux CPU scheduler, and why toleration does not force placement.


### K13 — Resources, QoS and autoscaling

**Prerequisites:** K12, D07, A11  
**Track:** core

**Theory objectives:**
- Effective Pod requests/limits including init and sidecars
- cgroups v2
- CPU throttling
- memory OOM
- Guaranteed/Burstable/BestEffort
- node pressure eviction
- quotas/LimitRange/PID limits
- reserved resources
- HPA/VPA/node autoscaling
- CPU/Memory/Topology Managers
- device plugins/DRA basics

**Guided practical work:** Run bounded CPU/memory workload with requests/limits; compare metrics and cgroup events; test HPA with controlled load.

**Troubleshooting / independent exercise:** Differentiate Pending, OOMKilled, eviction and throttle; diagnose HPA missing metric.

**Mastery gate / active recall:** Calculate resource requirements and distinguish scheduling requests from kernel enforcement.


### K14 — API security and identity

**Prerequisites:** K02, W07, A03  
**Track:** core

**Theory objectives:**
- PKI
- authentication methods
- client certs
- OIDC
- service accounts/projected tokens
- authorization RBAC/Node
- admission chain
- impersonation
- kubeconfig
- least privilege
- audit
- API bypass risks
- API Priority and Fairness preview

**Guided practical work:** Create scoped roles/bindings, service account and short-lived token; use kubectl auth can-i; audit allowed/denied requests.

**Troubleshooting / independent exercise:** Distinguish 401, 403 and admission rejection; diagnose expired cert or wrong audience.

**Mastery gate / active recall:** Explain authn -> authz -> admission ordering and why service account token is not root Linux privilege.


### K15 — Workload security, policy and supply chain

**Prerequisites:** K14, K09, D08, D11, A08  
**Track:** core

**Theory objectives:**
- Pod Security Standards/Admission
- legacy removed PSP awareness
- securityContext
- nonroot
- fsGroup
- capabilities
- seccomp
- SELinux/AppArmor
- read-only filesystem
- user namespaces
- secrets encryption/KMS
- multi-tenancy
- admission webhooks and ValidatingAdmissionPolicy
- Kyverno
- signed image enforcement
- node hardening
- security checklists

**Guided practical work:** Enforce restricted policy and image verification; test rejected privileged Pod, rotate synthetic secret, verify app still works.

**Troubleshooting / independent exercise:** Resolve policy denial without blanket exemptions; inspect audit and admission errors.

**Mastery gate / active recall:** Compare kernel controls, admission and network controls; verify signature by digest.


### K16 — Cluster operations and high availability

**Prerequisites:** K01, K14, S02, A18  
**Track:** core

**Theory objectives:**
- kubeadm lifecycle
- kubelet/runtime config
- node status/leases
- cordon/drain
- graceful shutdown
- swap
- versions/skew/compatibility
- control-plane HA
- stacked/external etcd
- cert renewal
- backup/restore
- cloud controller
- leader election
- API Priority and Fairness
- addons
- proxy types

**Guided practical work:** Upgrade supported lab sequence, replace node, practice cert renewal, backup and restore etcd into separate environment; HA topology if resources allow.

**Troubleshooting / independent exercise:** Diagnose API outage, expired cert, etcd quorum loss and failed upgrade; avoid unsafe force recovery.

**Mastery gate / active recall:** Write maintenance runbook with preflight/rollback constraints and verify health after recovery.


### K17 — Observability and production troubleshooting

**Prerequisites:** K13, K16, A13  
**Track:** core

**Theory objectives:**
- Events
- kubectl logs/describe/debug
- node logs
- kubelet/containerd
- CRI
- metrics/logs/traces
- Metrics Server
- Node Exporter
- cAdvisor
- kube-state-metrics
- Prometheus Operator
- Grafana
- Loki
- Tempo
- OpenTelemetry
- Hubble
- SLO alerting
- telemetry sampling

**Guided practical work:** Build monitoring for continuing app and cluster; correlate node pressure, kubelet logs, API events and application traces.

**Troubleshooting / independent exercise:** Blind incidents across DNS, TLS, routing, Pod lifecycle, CSI, API latency, quota and node pressure.

**Mastery gate / active recall:** Identify root cause from evidence, propose smallest safe fix and quantify recovery.


### K18 — Extending Kubernetes and GitOps

**Prerequisites:** K02, K15, K17, S03  
**Track:** core

**Theory objectives:**
- CRDs schemas/defaulting/validation/version conversion
- custom resources
- controller watches/informers/work queues
- idempotent reconcile
- operators
- finalizers
- API aggregation
- admission best practices
- compute/network/storage extensions
- Helm
- Kustomize
- Argo CD
- drift and promotion

**Guided practical work:** Build small controller for toy resource; package app with Helm and deploy via GitOps; verify rollback and drift reconciliation.

**Troubleshooting / independent exercise:** Diagnose controller retry/finalizer, Helm rendering or GitOps sync failure.

**Mastery gate / active recall:** Distinguish declarative delivery from controllers; explain how CRD differs from aggregated API.


### K19 — Advanced and version-gated Kubernetes concepts

**Prerequisites:** K13, K15, K16, K18  
**Track:** version-aware

**Theory objectives:**
- Workload/PodGroup/CompositePodGroup APIs
- gang and topology-aware scheduling
- workload-aware preemption
- node declared features
- DRA objects/resource claims/device classes/device taints
- pod-level resource managers
- scheduler tuning/hardening
- mixed-version proxy
- coordinated leader election
- Windows containers/network/storage/resource/security awareness
- Windows node security and workload isolation comparison
- DRA observability
- device taints and tolerations
- scheduling building blocks and workloadbuilder awareness

**Guided practical work:** Use only APIs supported by pinned version and feature gates; run one supported DRA or scheduling experiment, otherwise analyze versioned examples and recorded traces. Windows optional separate host.

**Troubleshooting / independent exercise:** Diagnose unsupported API, unavailable feature gate or missing driver; distinguish experimental from stable.

**Mastery gate / active recall:** Read official versioned docs and identify requirements, maturity and operational risk before adopting feature.


### K20 — Kubernetes graduation project

**Prerequisites:** K05, K08, K11, K13, K15, K17, K18, K19  
**Track:** capstone

**Theory objectives:**
- Integrate full stack
- declarative deployment
- runtime
- network/storage policy
- secure identity
- resource management
- observability
- backup and recovery

**Guided practical work:** Migrate continuing app to cluster, expose HTTPS, apply policies, resource limits, CI digest promotion, GitOps, metrics, backups; test node/route/storage faults.

**Troubleshooting / independent exercise:** Blind cross-layer incident set with safe scope and rollback.

**Mastery gate / active recall:** Explain complete request and workload lifecycle and demonstrate verified recovery without tutorial.


## Stage P — Production infrastructure engineering and final integration

**Estimated effort:** 100 h. Finish with independent design and investigation rather than another tool installation.

Reference families: [SRE books](https://sre.google/books/), [Ansible](https://docs.ansible.com/), [Kubernetes Tasks](https://kubernetes.io/docs/tasks/)


### P01 — Platform architecture and tradeoffs

**Prerequisites:** K20  
**Track:** core

**Theory objectives:**
- Requirements
- workload characteristics
- failure domains
- capacity/cost
- availability
- managed vs self-hosted
- threat model
- multi-tenancy
- disaster recovery
- architecture decision records

**Guided practical work:** Design two architectures for same workload; estimate resources and failure impact; justify selected tradeoffs.

**Troubleshooting / independent exercise:** Review an overengineered or under-redundant architecture against constraints.

**Mastery gate / active recall:** Defend design, identify known unknowns and define acceptance criteria.


### P02 — Delivery, operations and reliability

**Prerequisites:** P01, D11, K18  
**Track:** core

**Theory objectives:**
- Build once/promote digest
- GitOps
- environment isolation
- release strategies
- canary/blue-green
- migration compatibility
- rollback
- incident management
- SLOs/error budgets
- runbooks
- change control

**Guided practical work:** Deliver a backwards-compatible app/schema change; test rollback, SLO alert and incident communication.

**Troubleshooting / independent exercise:** Recover failed rollout with minimal impact; distinguish rollback from database recovery.

**Mastery gate / active recall:** Show measured before/after, safe change plan, and evidence-backed RCA.


### P03 — Final cross-layer capstone and oral exam

**Prerequisites:** P02  
**Track:** capstone

**Theory objectives:**
- Hardware to application request
- Linux kernel to OCI runtime to Kubernetes control plane
- network/web/PKI/identity
- storage consistency
- distributed failures
- security and performance

**Guided practical work:** Deploy same app in native Linux, Compose and Kubernetes; maintain architecture diagrams, packet traces, cgroup evidence, backup restore results and incident reports. Run randomized faults with hidden causes.

**Troubleshooting / independent exercise:** Blind faults selected from independent layers; collect evidence before changes; require safe rollback and validation.

**Mastery gate / active recall:** Explain from first principles, implement independently, troubleshoot novel fault, compare alternatives and justify operational decision.


## 4. Cross-layer equivalence and prerequisite matrix

Use these links to create a "Where this appears next" panel and a reverse "What makes this work?" panel. Do not imply 1:1 equivalence; for example, Kubernetes scheduling places Pods on nodes, while Linux scheduling selects runnable tasks; a Kubernetes namespace is an API organizational scope, not a kernel namespace. Runtime paths differ by CNI, runtime, CSI and proxy implementation.

| Concept | Hardware/Linux/Web | Docker | Runtime bridge | Distributed/Kubernetes |
|---|---|---|---|---|
| CPU architecture and binaries | F01 F07 L05 | D02 D03 | R01 | K01 K03 K12 |
| CPU scheduling and quota | F02 F08 A11 A16 | D07 | R01 R02 | K12 K13 |
| Memory and OOM | F09 A11 A16 | D07 | R01 R02 | K13 K17 |
| PID 1, signals and reaping | F08 L07 A16 | D04 | R01 R02 | K03 K04 |
| Namespaces and resource isolation | A16 A08 | D01 D08 | R01 R03 | K03 K15 |
| Filesystems, layers and mounts | F10 L08 A16 | D05 | R01 R02 | K10 K11 |
| Persistent storage and durability | F04 L09 A19 A20 | D05 D09 | R03 | K10 K11 |
| NIC, Ethernet, VLAN and MTU | F05 N01 N02 N08 | D06 | R03 | K06 K09 |
| Routing and address allocation | N02 N03 N08 N09 | D06 D12 | R03 | K06 K07 K09 |
| TCP and UDP sockets | N04 N05 | D06 | R03 | K06 K07 K08 |
| NAT, firewall and conntrack | N07 N10 | D06 D08 | R03 | K07 K09 |
| DNS resolution | N06 A01 A09 | D06 D10 | R03 | K07 K09 |
| HTTP and API protocols | W02 W06 W08 | D01 D10 | R02 R03 | K02 K08 |
| TLS and PKI | W03 W04 W05 | D08 D10 | R03 | K08 K14 K16 |
| Auth and access control | L06 W07 A03 | D08 D10 | R03 | K14 K15 |
| Proxies and health checks | W09 L07 A18 | D04 D09 D12 | R03 | K03 K07 K08 |
| Config and secret lifecycle | L04 L13 W07 | D03 D09 | R01 | K05 K14 K15 |
| Supply chain and artifact integrity | L05 W03 A10 | D03 D10 D11 | R01 R02 | K03 K15 K18 |
| Consensus and failover | A17 A18 | D12 | — | K01 K16 S02 |
| Desired state and reconciliation | L13 A17 | D09 D12 | — | S03 K02 K04 K18 |
| Observability and performance | A11 A12 A13 N10 | D04 D07 | R02 | K13 K17 |
| Hardware accelerators and topology | F02 F03 F05 A14 | D07 D08 | R03 | K13 K19 |


## 5. Certification and documentation coverage matrix

This maps official **topic groups** to the curriculum, not a certified audit of every individual objective, command or utility. The website must create a separate item-level audit before claiming full exam coverage. Fetch current official objectives; record exam/version, objective ID, weight, link, all skills and utilities, lesson IDs, lab IDs, and review status. Mark missing or obsolete objectives instead of silently skipping. Maintain legacy exam lessons separately from modern defaults. Never install unsupported services exposed to the internet solely for exam preparation.

| Exam / group | Module coverage |
|---|---|
| LPIC-101: 101 architecture | F01–F07, L01, L10 |
| 102 installation/packages | L01, L05, L08 |
| 103 GNU/Unix commands | L02–L04, L07, F08 |
| 104 devices/filesystems | L02, L06, L08–L09 |
| LPIC-102: 105 shell/scripting | L03–L04 |
| 106 desktops/interfaces | L12 |
| 107 administration | L06, L11–L13 |
| 108 essential services | L11–L12, A02 |
| 109 networking | N01–N07 |
| 110 security | L06, W03–W05, A07, A09 |
| LPIC-201: 200 capacity planning | A11–A13, F04, N10 |
| 201 kernel | F07, L10, A11 |
| 202 startup | L01, L07, L10 |
| 203 filesystem/devices | L08, L10 |
| 204 advanced storage | L09, A19–A20 |
| 205 network configuration | N03, N07–N10 |
| 206 maintenance | L05, L09, L11, L13 |
| LPIC-202: 207 DNS | N06, A01, A09 |
| 208 web services | W05, W09, A01 |
| 209 file sharing | A01, A04–A06 |
| 210 network client management | N02, N03, A01, A03 |
| 211 email | A02 |
| 212 system security | N07, N09, A01, A07–A10 |
| LPIC-300: 301 Samba basics | A04, A06 |
| 302 Samba and AD domains | A05, A06 |
| 303 Samba share configuration | A04, A05 |
| 304 client configuration | A03–A05 |
| 305 Linux identity/file sharing | A01, A03, A06 |
| LPIC-303: 331 cryptography | W03–W05, A09 |
| 332 host security | A07–A10 |
| 333 access control | L06, A03, A07–A08 |
| 334 network security | N07–N10, A09–A10 |
| 335 vulnerabilities/assessment | W10, A10 |
| LPIC-305: 351 virtualization | A14–A15 |
| 352 container virtualization | A16, D01–D13, R01–R03, K01–K04, K18 |
| 353 provisioning | L13, A15 |
| LPIC-306: 361 HA clusters | A17–A18, W09 |
| 362 HA cluster storage | A19 |
| 363 distributed storage | A20 |
| 364 single-node HA | F04–F05, L09, N08–N10, A20 |

### Docker Learn coverage

Core container learning: D01–D09 and D10 (first execution, build, image cache, multi-stage, storage, Compose, registry). Trusted image delivery and hardened base images, VEX, signing, provenance, scanning and build policy: D03, D08, D11 and K15. Kubernetes trusted admission guide: K15. Additional catalog-specific integrations: optional extensions after D13/K20 (Docker Sandboxes for AI agents, sandbox kits, network/credential proxy, native desktop integration, specialized Backstage/OpenShift hardened images and corporate proxy CA). They are not required for Linux/OCI/Kubernetes mastery; add separate lessons if pursuing literal coverage of every Docker Learn product guide. The catalog changes over time.

### Kubernetes Concepts coverage

| Official section | Modules |
|---|---|
| Overview and API object model | K01–K02 |
| Cluster architecture | K01, K16, K19 |
| Containers | R01–R03, K03 |
| Workloads and autoscaling | K03–K04, K13, K19 |
| Services/load balancing/networking | K06–K09 |
| Storage | K10–K11 |
| Configuration | K05, K13–K14 |
| Security and policies | K09, K14–K15, K19 |
| Scheduling/preemption/eviction | K12–K13, K19 |
| Resource management / DRA | K13, K19 |
| Cluster administration | K16–K17, K19 |
| Windows | K19 optional awareness; separate Windows lab if desired |
| Extending Kubernetes | R03, K18–K19 |

The index inspected includes new Workload/PodGroup/CompositePodGroup, gang scheduling and DRA topics. Do not assume they're available in every cluster. Pin a supported release and feature maturity per lesson. Gateway API is separately installed/implemented; Kubernetes Service proxy and CNI implementations vary. Check current feature-gate and compatibility documentation.

## 6. Continuous application project

Use one synthetic application throughout: a small Python FastAPI service, PostgreSQL, Redis, worker queue, and static browser client. Include endpoints `/health/live`, `/health/ready`, `/api/items`, and a deliberately controlled slow route in lab only. Use seeded fake data. Start with a single native process and filesystem; add components only when prerequisites are covered.

- F–L: compile small helper, create native API and systemd service, permissions, logs and backup.
- N–W: attach native clients, DNS, virtual networks, proxy, HTTPS/mTLS, authentication and request capture.
- A: harden service, add capacity metrics, test DB restore and HA, manually demonstrate isolation.
- D: build optimized non-root images, use Compose, named volumes, networks, private registry and CI integrity checks.
- R: trace an image into runtime content store, snapshots, OCI process and Linux cgroups.
- S: introduce cache, asynchronous queue, bounded retries and desired state reconciliation.
- K: migrate to Pods/Deployments, Services, Gateway API, PVCs/CSI, policies, resource constraints, monitoring, GitOps. DB operator and external storage are extensions; don't imply StatefulSet provides database replication or HA by itself.
- P: run an evidence-driven failure exercise on each architecture and compare operations, limitations and trade-offs.

Acceptance: functional HTTP requests, expected auth policy, graceful stop, persistent data after replacement, tested backup restore, measured failover, digest-pinned delivery, observability and safe cleanup. Save actual lab outputs in portfolio; do not mark unexecuted labs complete.

## 7. Interactive visualizations and exercises

Build small purposeful simulators rather than pretending to reproduce a real OS in JavaScript. Each must disclose model simplifications, provide a reset/replay, and let the learner change inputs and predict output before stepping. Include accessible table/text alternatives and deterministic grading. Real-world labs are separate.

| Simulator | Related modules | Inputs and observable outputs |
|---|---|---|
| CPU scheduling | F02, F08, A11, D07, K13 | Arrival times, task CPU demand, weights/quotas; timeline, run queue and throttling |
| Virtual memory | F09, A11, A16 | Page references, frame count, COW; mappings, page faults and bounded OOM illustration |
| File descriptors and OverlayFS | F10, L08, A16, D05 | Open/link/unlink/copy-up; inode references, visible merged paths, space accounting |
| Network topology builder | N01–N10, D06, K06–K09 | Hosts, interfaces, switches/routers, IPs, routes, MTU, NAT, ACLs; packet trace and drops |
| TCP/UDP/QUIC flow | N04–N05, W06 | Sequence/ACK, loss/RTT, windows, protocol; packet timeline and retransmission (simplified) |
| DNS resolver | N06, A09, K07 | Zone/delegation/cache/TTL; lookup steps, NXDOMAIN/SERVFAIL, cache hits |
| HTTP and TLS request inspector | W01–W06, K08 | URL, DNS, transport, cert chain, SNI, ALPN, proxy config; layered request timeline and validation errors |
| Authentication lab | W07, K14 | Token claims, signature status, audience, role; validation/authz decision, synthetic tokens only |
| Proxy and load balancer | W09, A18, K08 | Backends, health, strategy, timeouts; chosen backend, latency and error status |
| Container isolation explorer | A16, D01, R01, K03 | Namespace sharing, capabilities, mounts, cgroup limits; visibility matrix and decision trace |
| Build cache and layers | D02–D03 | Dockerfile order, changed files, base architecture; cache hit/miss graph and layer history |
| Distributed consensus | A17, S02, K16 | 3/5 nodes, partition, leader election; quorum and accepted operations, simplified Raft model |
| Kubernetes reconciliation | S03, K02–K04 | Desired replicas, failures, rolling update; object state transitions and reconciliation actions |
| Kubernetes scheduler | K12–K13 | Node resources, requests, affinity, taints, topology; filter reasons and selected node |
| Storage lifecycle | K10–K11 | PVC, StorageClass, node constraints, access modes; provision/attach/mount events |
| Incident workbench | A13, D13, K17, P03 | Hidden fault seed, logs/metrics/pcap excerpts; hypotheses, diagnostics, evidence and rubric |

Network simulator should resemble an educational packet tracer: editable topology with host/router/switch/DNS/proxy/server and later container/Pod/node elements; interface/link configuration; routing and firewall rules; packet detail tree, hex view for selected supported headers, chronological event list, layer-by-layer step/playback, inspect dropped-packet reason. Use original toy protocol/state models and downloadable real sample captures; don't claim it implements all of Wireshark or Cisco Packet Tracer. In browser-only mode no real raw sockets or privileged network changes.

## 8. Example of desired lesson depth (W05, TLS certificate validation)

**Problem:** A native HTTPS service is reachable via TCP but the client rejects its certificate. Identify trust failure rather than assuming firewall failure.

**Mechanism:** TCP (or QUIC for HTTP/3) transports bytes. TLS negotiates protected communication and authenticates a peer according to the chosen handshake. In a typical full certificate-authenticated TLS 1.3 handshake, ClientHello/ServerHello establish key agreement; subsequent handshake messages are protected by handshake traffic keys. The certificate chain supplies public key identity material, CertificateVerify proves possession of the relevant private key, and Finished authenticates the handshake transcript. The client must validate the chain to a trusted anchor, hostname and validity time according to its policy. Encryption is not equivalent to authentication. A successful TCP handshake is not evidence that TLS or HTTP succeeds.

**Prediction:** A certificate is valid for `api.lab.test`, signed by the lab CA. What changes if the client connects with `https://127.0.0.1:8443` instead? What if it connects using the correct hostname but lacks the CA? Require explanation before feedback.

**Real lab (manual in disposable VM):** generate short-lived lab-only root and server certificates with OpenSSL using SAN `DNS:api.lab.test`; configure a local HTTPS server listening on loopback 8443, with certificate and key accessible only to the lab service. Provide checked setup scripts and validate their actual execution before publication. Test:

```bash
# Correct name, explicit lab CA, local destination; no real DNS changes.
curl --cacert ./lab-ca.pem \
  --resolve api.lab.test:8443:127.0.0.1 \
  https://api.lab.test:8443/health/ready

# Inspect chain and explicitly verify hostname.
openssl s_client -connect 127.0.0.1:8443 \
  -servername api.lab.test -CAfile ./lab-ca.pem \
  -verify_hostname api.lab.test -verify_return_error </dev/null
```

Expected when setup is correct: HTTPS response and successful certificate verification. Remove explicit CA (unless already trusted), use a mismatched hostname, then restore correct settings. Inspect error, trust chain, dates and SAN rather than bypassing verification with insecure flags. Stop only the lab service and remove the disposable certificate material. This is an illustrative lesson contract; server setup and commands must be validated in the pinned environment before being published as executable lab.

**Assessment:** learner explains why DNS resolution, TCP establishment, TLS verification, HTTP status and application authorization are separate success criteria; independently fixes a missing intermediate or hostname error. Transfer link D10 registry trust and K08/K14 TLS.

## 9. Website implementation brief for Codex

### Product behavior

Personal, local-first learning platform with a clear curriculum sidebar, dependency graph, module and lesson routes, search, topic backlinks, progress dashboard, review queue, notes, labs, quizzes, simulator workspace, incident workbench, reference library and portfolio export. Responsive desktop-first interface for technical diagrams and terminal output; mobile reading and recall supported. Keyboard accessible, high contrast, dark/light modes, no decorative images required. Prefer navigation by stable IDs and deep links.

### Suggested implementation (not mandatory stack)

Use a TypeScript web application (e.g. Next.js), Markdown/MDX content restricted to trusted repository authors, local SQLite or another durable local store with migrations, schema validation (e.g. Zod), a test runner, and SVG or canvas for interactive diagrams. First release should start with ordinary local development commands, without Docker/Kubernetes. If existing repository has a stack, inspect and adapt instead of replacing it unnecessarily. Keep UI, domain models, content, simulation state, assessment logic and lab execution boundaries separate. No required paid AI API or cloud service. Optional AI tutor may be added later with explicit consent and source-grounded behavior; never make it the sole grading mechanism.

### Content layout

```text
content/
  curriculum.json               # generated/validated catalog (companion file)
  references.json               # primary sources, versions, last checked
  stages/F/F01/module.json
  stages/F/F01/lessons/01.mdx
  stages/F/F01/labs/01.json
  stages/F/F01/assessments.json
  ...
  maps/cross-layer.json
  coverage/lpic-objectives.json
  coverage/docker-guides.json
  coverage/kubernetes-concepts.json
fixtures/                      # synthetic logs, configs, packet captures, traces
simulators/                    # pure models and tests
lab-scripts/                   # reviewed manual VM-only scripts
```

### Minimum data contracts

```ts
type Module = {
  id: string; title: string; prerequisites: string[];
  track: 'core' | 'certification-depth' | 'version-aware' | 'capstone';
  theory: string[]; guidedLab: string; troubleshooting: string;
  masteryGate: string; referenceCandidates: string[];
};
type Lesson = {
  id: string; moduleId: string; title: string; prerequisiteLessonIds: string[];
  objectives: string[]; contentPath: string; diagramIds: string[];
  labIds: string[]; assessmentIds: string[]; relatedModuleIds: string[];
  sources: { url: string; section?: string; verifiedAt: string; version?: string }[];
  status: 'planned' | 'draft' | 'reviewed' | 'validated';
};
type Lab = {
  id: string; lessonId: string; mode: 'simulation' | 'manual-vm' | 'recorded' | 'isolated-live';
  environment: string; softwareVersions: Record<string,string>;
  prerequisites: string[]; safetyWarnings: string[]; setup: string[];
  tasks: { instruction: string; hints: string[]; expectedEvidence: string[] }[];
  verification: string[]; rollback: string[]; cleanup: string[];
  validationStatus: 'not-run' | 'tested' | 'simulation-tested';
};
type Assessment = {
  id: string; lessonId: string; kind: 'recall' | 'predict' | 'interpret' | 'practical' | 'design';
  prompt: string; rubric: string[]; hints: string[]; explanation: string;
  conceptIds: string[];
};
```

Progress entities: learner, lesson attempts, concept mastery, assessment attempts, lab evidence (sanitized), review items (dueAt, interval, success/failure), notes, overrides, and stage gates. Store elapsed time as informational only. Export/import progress and Markdown notes; allow backup and deletion. Persist progress across reloads. No real secrets in evidence; warn on token patterns and redact before persistence. A local app still needs input validation, safe rendering and protection against stored XSS.

### Functional acceptance criteria

- Import all module IDs and validate DAG (no cycles, missing prerequisites, duplicates or orphaned mappings). Show all planned modules without fake completion; show lesson authoring/validation status separately from learner mastery.
- Selecting a lesson opens theory, practice, troubleshooting, recall and related-layer links. Prerequisite gate explains gaps and permits explicit evidence-based test-out.
- Quizzes hide answers until attempt/reveal; deterministic exercises evaluate observable state; free-form responses use a visible rubric/manual self-assessment if no validated grader. Persist attempt history and due reviews.
- Simulator can change inputs, reset, step, display reasoning and handle invalid input. Automated tests verify representative states and known edge cases; display that simulation is simplified.
- Manual labs include instructions, downloadable fixtures, explicit expected evidence, rollback/cleanup, and validation status; never claim an actual command ran just because learner clicked a button.
- Search across topics and concepts, filter by certification/priority/status, navigate back and forward, export progress/notes, and render on mobile. No mandatory external dependencies for core reading and simulations.
- Source/coverage dashboard records verified dates and version drift; outdated sources flag lessons for review. Avoid embedding copyrighted documentation verbatim. Validate internal links and schemas in CI.

### Build plan and definition of done

1. Inspect repo and choose local architecture. Create content models, import companion JSON, validate graph, build navigation/progress/search and a minimal vertical slice (F07, N04, W05). Mark unwritten content planned.
2. Build teaching and assessment components, local persistence, review queue and manual lab viewer; implement CPU, packet flow, DNS and TLS simulators with unit and browser tests. Add a lesson-authoring guide matching section 2.
3. Author and validate F/L/N/W in order; grow labs incrementally. Each module must have complete lesson content, references, assessment and safe lab evidence before status validated. Do not spend one response generating shallow placeholder lessons for all modules.
4. Author A, then D/R, S, K and P in dependency order; add progressively advanced simulations and same-app capstones. Implement optional live VM integration only after security design and user opt-in.
5. Perform objective-level source audit and content QA, test learning flows, accessibility, persistence, import/export and lab cleanup. Run the website tests; report what is complete, what is only planned, what was executed and what remains unverified.

**Important instruction to Codex:** Treat this roadmap as curriculum source of truth. Do not omit, rename or reorder modules silently. New lessons may be added with IDs and rationale. Build infrastructure first, then author content in milestone batches. Never report that the entire academy is complete when only navigation or syllabus exists. Keep a `STATUS.md` and content coverage manifest with actual completion and validation state. If only a subset can be implemented in a session, finish a coherent vertical slice and document remaining work.

## 10. Resource library

The LPIC, Docker Learn and Kubernetes Concepts indexes were opened on 2026-12-05. Other links below are reference candidates for lesson-level verification, not claims that all linked pages were individually checked. For protocol RFCs, check status, updates and obsoletes links before publishing; for software, pin actual supported versions and feature gates.



- [LPI-1](https://www.lpi.org/our-certifications/exam-101-102-objectives/)
- [LPI-2](https://www.lpi.org/our-certifications/exam-201-202-objectives/)
- [LPI-300](https://www.lpi.org/our-certifications/exam-300-objectives/)
- [LPI-303](https://www.lpi.org/our-certifications/exam-303-objectives/)
- [LPI-305](https://www.lpi.org/our-certifications/exam-305-objectives/)
- [LPI-306](https://www.lpi.org/our-certifications/exam-306-objectives/)
- [LPI learning](https://learning.lpi.org/)
- [Linux kernel](https://docs.kernel.org/)
- [Linux man pages](https://man7.org/linux/man-pages/)
- [OSTEP](https://pages.cs.wisc.edu/~remzi/OSTEP/)
- [systemd](https://www.freedesktop.org/software/systemd/man/latest/)
- [IETF RFCs](https://www.rfc-editor.org/)
- [TCP RFC 9293](https://www.rfc-editor.org/rfc/rfc9293)
- [QUIC RFC 9000](https://www.rfc-editor.org/rfc/rfc9000)
- [DNS RFC 1034](https://www.rfc-editor.org/rfc/rfc1034)
- [DNS RFC 1035](https://www.rfc-editor.org/rfc/rfc1035)
- [HTTP semantics RFC 9110](https://www.rfc-editor.org/rfc/rfc9110)
- [HTTP/1.1 RFC 9112](https://www.rfc-editor.org/rfc/rfc9112)
- [HTTP/2 RFC 9113](https://www.rfc-editor.org/rfc/rfc9113)
- [HTTP/3 RFC 9114](https://www.rfc-editor.org/rfc/rfc9114)
- [TLS 1.3 RFC 8446](https://www.rfc-editor.org/rfc/rfc8446)
- [OAuth security RFC 9700](https://www.rfc-editor.org/rfc/rfc9700)
- [OIDC core](https://openid.net/specs/openid-connect-core-1_0.html)
- [OWASP](https://owasp.org/)
- [Docker Learn](https://docs.docker.com/learn/content/)
- [Docker Engine](https://docs.docker.com/engine/)
- [Docker Build](https://docs.docker.com/build/)
- [Docker Compose](https://docs.docker.com/compose/)
- [OCI specs](https://opencontainers.org/)
- [containerd](https://containerd.io/)
- [CNI](https://www.cni.dev/)
- [CSI](https://github.com/container-storage-interface/spec)
- [Kubernetes Concepts](https://kubernetes.io/docs/concepts/)
- [Kubernetes Tasks](https://kubernetes.io/docs/tasks/)
- [Kubernetes enhancements](https://github.com/kubernetes/enhancements)
- [Gateway API](https://gateway-api.sigs.k8s.io/)
- [Cilium](https://docs.cilium.io/)
- [Ceph](https://docs.ceph.com/)
- [Longhorn](https://longhorn.io/docs/)
- [etcd](https://etcd.io/docs/)
- [Ansible](https://docs.ansible.com/)
- [Prometheus](https://prometheus.io/docs/)
- [OpenTelemetry](https://opentelemetry.io/docs/)
- [SRE books](https://sre.google/books/)
- [Samba](https://wiki.samba.org/)
- [FreeIPA](https://www.freeipa.org/)
- [Libvirt](https://libvirt.org/)
- [Performance](https://www.brendangregg.com/)



Recommended reading, selectively alongside lessons: *Code* (Charles Petzold), *Computer Systems: A Programmer's Perspective*, *Operating Systems: Three Easy Pieces*, *How Linux Works* (Brian Ward), *The Linux Programming Interface* (Michael Kerrisk), *Computer Networking: A Top-Down Approach*, *TCP/IP Illustrated*, *High Performance Browser Networking*, *Bulletproof TLS and PKI*, *Systems Performance* (Brendan Gregg), *Designing Data-Intensive Applications*, *Kubernetes in Action*, and Google SRE books. Use newer upstream documentation for version-sensitive details.

## 11. Scope and limitations

This is a comprehensive curriculum blueprint, not a finished set of full lesson manuscripts, scripts, verified commands or a built website. All major LPIC exam groups and Kubernetes Concepts sections are represented; an individual objective/guide audit is a required implementation milestone. Specialized Docker AI Sandbox guides and Windows Kubernetes are optional branches. Full electrical engineering, frontend development, cloud-provider certification, advanced database administration and offensive security are out of scope. The emphasis is on Linux-based infrastructure and transferable engineering. Stage duration and technology choices are recommendations; adjust after diagnostic assessments and hardware checks.
