## Why representation matters

Imagine a receiver reads a four-octet binary header 00 50 01 BB. The producer intends a payload length of eighty and an identifier of 443. The receiver reports length 20,480 and identifier 47,873. Both machines recorded identical bytes. On another day an ARM64 executable copied to an x86-64 Linux server fails to launch. Increasing memory, restarting the service or changing routing cannot repair these faults. You need to understand the contract that gives a sequence of bits meaning.

A bit is a binary digit; an octet is eight bits. Memory and transport systems carry patterns, but patterns are not inherently numbers, characters, addresses or instructions. The interpretation contract supplies the field boundaries, width, representation, byte order and, for instructions, the ISA. The producer and consumer must agree. Evidence of matching bytes does not alone establish matching meaning.

There are no prerequisite modules. Start with the diagnostic: explain two different interpretations of FF and why UTF-8 is not encryption. If you already know the topic, attempt the simulator prediction, independent header decoder, native program inspection and assessment without hints. Correct answers alone do not replace evidence of practical competence.

```component
boundary
```

We will derive positional numbers and masks, then signed integers and byte order, encode text, and trace the translation of source into instructions. These tools help diagnose later Linux, networking, containers and Kubernetes problems.

## Binary and hexadecimal

### Positional notation and width

The decimal number 178 has weights of hundreds, tens and units. In binary, eight bit positions numbered seven through zero have weights 128, 64, 32, 16, 8, 4, 2 and 1. The pattern 10110010 means 128+32+16+2=178 when interpreted as unsigned. Hexadecimal is a compact notation for exactly the same number: each digit corresponds to four bits. Split 10110010 into 1011 (B) and 0010 (2), yielding B2. Convert back as 11×16+2=178. A prefix 0x denotes hexadecimal in many programming languages, not a byte stored somewhere.

| Bits | Hex | Unsigned decimal |
| --- | --- | --- |
| 00000000 | 00 | 0 |
| 00001111 | 0F | 15 |
| 01010000 | 50 | 80 |
| 10110010 | B2 | 178 |
| 11111111 | FF | 255 |

For n bits there are 2^n distinct patterns; unsigned values range from zero to 2^n−1. An eight-bit field cannot hold unsigned 256, and a 16-bit field cannot hold unsigned 65,536. Extra physical RAM does not change the width of a protocol field. A displayed leading zero does not change an integer's value but can identify the intended field width: 00 50 describes two octets. To split unsigned 300 into two significant octets, divide by 256: quotient one, remainder 44 (2C hex). The numerical representation is 012C. The actual byte order in storage is a separate choice.

Distinguish decimal 50, hexadecimal 0x50 (decimal 80), and text "50" (UTF-8 bytes 35 30). Reformatting a number is harmless until another consumer reparses it under the wrong assumptions.

```component
notation
```

## Signed integers and finite arithmetic

In the common two's-complement representation the high bit has weight −2^(n−1); lower bits retain their positive weights. To decode, read the unsigned value U and subtract 2^n if the high bit is set. For eight bits, FF is unsigned 255 or signed −1; 80 is unsigned 128 or signed −128; 7F is 127 in both views. The signed range is −128 through +127. Encode −5 in eight bits by inverting 00000101 and adding one: 11111010 + 1 = 11111011 (FB). Check: 251−256=−5.

### Arithmetic versus interpretation

An eight-bit adder keeping only the low eight bits returns 00 for FF+01. The unsigned mathematical result is 256 and exceeds the range; signed −1+1 is zero, so signed overflow does not occur. For 7F+01 the pattern is 80. The unsigned result 128 fits; signed 127+1 overflows. Carry and signed overflow are different conditions. Instruction sets can expose them separately.

Do not infer language behavior solely from a simplified circuit. C unsigned arithmetic wraps modulo the range of the resulting unsigned type, while ordinary signed overflow is undefined behavior. Small integer types can undergo integer promotions before arithmetic, so verify the type of the expression. Python integers are arbitrary precision within available memory, not fixed-width machine words; 255+1 is 256, and (255+1) AND 0xff explicitly models retaining eight bits. Bounds checks must happen before converting untrusted lengths into smaller types or allocating buffers.

Zero-extending eight-bit FB to 16 bits produces 00FB, preserving unsigned 251. Sign-extending it gives FFFB, preserving signed −5. Truncation discards higher bits and need not preserve the number. If a collector interprets signed FFFF as unsigned 65,535 instead of −1, a metric spike could be a decoding failure rather than a sensor problem. Compare raw bytes, producer schema, and decoder. A negative sentinel must never silently become a large allocation size.

```component
signed-trap
```

## Bit masks and CIDR prefixes

AND keeps a bit only when both inputs are one. OR sets a bit when either input is one. XOR produces one when inputs differ. NOT complements bits within an explicitly chosen width. Shifting nonnegative integers right by k discards the lowest k bits, and shifting left by k multiplies by 2^k before any width restriction. Signed shifts and over-wide shifts have language-specific constraints.

For flags byte 0x2d (00101101), mask 0x08 selects bit 3. AND returns 0x08, so the bit is set. OR with 0x02 sets bit 1, returning 0x2f. AND with the eight-bit complement of 0x04 (0xfb) clears bit 2, yielding 0x29. XOR with 0x01 toggles bit 0, yielding 0x2c. To extract bits 5:4, shift right four and mask with 0x03; the result is 2. Each calculation starts from the original flags. Parenthesize mask tests and distinguish extracting a field from modifying the underlying word.

```component
mask-code
```

### Worked IPv4 example

A /26 IPv4 prefix has 26 leading one bits in a 32-bit mask, followed by six zeros: FF FF FF C0, or 255.255.255.192. For the documentation address 192.0.2.173, the last octet 10101101 AND 11000000 yields 10000000 (128). The first 24 bits are unchanged, so the canonical prefix is 192.0.2.128/26. Six remaining bits give 64 possible addresses, .128 through .191. Do not equate the block size to generally assignable hosts without considering network/broadcast semantics and special prefixes.

The general mask construction for prefix p in 0..32 is a 32-bit all-ones value shifted left by 32−p, restricted to 32 bits. Handle p=0 separately in C to avoid shifting a 32-bit type by its full width. Compare an address with a prefix by masking the address and comparing the resulting integer with the canonical network. RFC 4632 section 3.1 describes prefix notation. Routing adds longest-prefix matching and policy; those will be covered in later modules.

A Kubernetes IP pool incorrectly defined as /27 rather than /26 might make legitimate addresses fall outside the configured block. Before changing forwarding state, verify membership mathematically. A prefix describes a set of addresses; it is not itself a firewall policy.

## Byte order and serialization

Endianness is the mapping of significant octets onto addresses or serialized positions. It is not the direction a human reads a hexadecimal numeral or the order in which bits travel on every physical link.

For unsigned 0x12345678, big-endian memory at increasing addresses is 12 34 56 78; little-endian memory is 78 56 34 12. Both can represent the same number when decoded according to their respective order. A single octet has no multi-octet byte-order distinction.

```component
byte-layout
```

For wire bytes 01 BB, a big-endian decoder computes 1×256+187=443. A little-endian decoder computes 187×256+1=47873. Changing the decoder changes weights, not the bytes. A little-endian sender and a big-endian receiver can communicate correctly by implementing the same serialized format. IPv4's convention is specified in RFC 791 Appendix B, but each format needs its own contract.

In C networking, htons and htonl convert 16-bit and 32-bit unsigned values respectively from host to network order; ntohs and ntohl reverse that conversion. They do not operate on arbitrary strings. If copying from a byte buffer, beware of struct padding, alignment, effective type and offset assumptions. Decode separate octets or copy into an appropriately typed variable before applying conversion. In Python, int.from_bytes(data, "big", signed=False) expresses the decoder's contract directly.

```component
predict-wire
```

Predict both results for 00 50 and FF 00 before using the Byte Inspector. Change only the selected order, hold the sample constant, and trace which octet gets weight 256.

```component
byte-simulator
```

The simulation models an unsigned 16-bit field. It does not parse a complete IP or TCP header, send packets, infer protocol version or simulate a host memory load. Its events read two octets, select weights, and return the sum. The following are hand-calculated expectations, not measured network evidence.

| Bytes | Big-endian | Little-endian |
| --- | --- | --- |
| 00 50 | 80 | 20480 |
| 01 BB | 443 | 47873 |
| FF 00 | 65280 | 255 |

The registered simulator offers valid presets; malformed input is exercised in the independent decoder. A one-octet buffer cannot yield a complete 16-bit field. Reject it rather than padding implicitly. For a real decoder check width and offsets, then semantic constraints before allocating or slicing based on untrusted lengths.

### Worked parsing boundary

A synthetic four-octet header has two unsigned big-endian fields: length at offsets zero and one, and identifier at offsets two and three. 00 50 01 BB means length eighty and identifier 443. If the receiver reads all four as one integer it loses field boundaries. If it interprets native little-endian integers without conversion it reads both incorrectly.

```component
header-code
```

The header alone is not the payload. A full protocol parser would enforce declared payload length against the received data and an application-specific maximum, and handle versioning and partial reads. The lab intentionally decodes a bounded, already-separated header only. These choices separate what the evidence can establish from what the model omits.

## Unicode and text boundaries

Unicode assigns values called code points to abstract text elements. Notation U+0041 identifies the Latin capital A. An encoding maps scalar values to code units; serialization represents those in octets. UTF-8 uses variable numbers of octets. A visible user-perceived character may contain multiple code points; byte count, code point count and displayed width can differ.

ASCII code points below U+0080 have a single UTF-8 octet. Other scalar values require two, three or four. Leading bits identify sequence length; continuation octets start with 10. A conforming decoder rejects overlong forms and encoded surrogate code points, among other invalid sequences. UTF-8 has no big- versus little-endian variant, while UTF-16 serializes 16-bit code units and therefore has byte-order considerations.

| Text | Code point(s) | UTF-8 octets |
| --- | --- | --- |
| A | U+0041 | 41 |
| é (precomposed) | U+00E9 | C3 A9 |
| e + combining acute | U+0065 U+0301 | 65 CC 81 |
| 😀 | U+1F600 | F0 9F 98 80 |

For U+00E9, decimal 233 fits eleven payload bits. The high five are 00011; low six are 101001. Insert the high five after 110 and low six after 10: 11000011 10101001 = C3 A9. Decode by stripping prefixes and computing 3×64+41=233. RFC 3629 sections 3–4 define valid UTF-8 sequences.

Two forms of é can look alike but have different code point sequences and bytes. Use normalization only when the protocol or application defines equivalence; do not casually normalize binary identifiers or secrets. Truncating at an arbitrary byte offset can split a UTF-8 sequence. A log collector, transport, storage and browser may interpret text differently; a successful terminal display is not proof of correct end-to-end encoding.

In Python, str holds Unicode text, bytes an octet sequence. len("é") is one code point; len("é".encode("utf-8")) is two octets. When a protocol specifies byte length, count the encoded bytes. Reject malformed input according to the protocol rather than indiscriminately suppressing decoding errors.

Encoding transforms representation with a public rule, not a confidential key. Hex and Base64 are encodings, not encryption. Encryption aims at confidentiality with cryptographic keys and stated security assumptions. Hashing is a different transformation used for integrity or identity under suitable conditions, and is not generally reversible. These distinctions will matter when studying HTTP and tokens.

```component
text-trap
```

## Instructions and registers

An ISA specifies instruction encodings, visible state and required behavior. A compiler translates source semantics into target instructions and related data; an assembler emits machine encodings; a linker combines objects and resolves or records references; a loader maps the executable and establishes execution state. Each stage has its own contract. Disassembly reconstructs instruction mnemonics from bytes, not necessarily the original source or algorithm.

```component
instruction-flow
```

The conceptual instruction cycle is: use an instruction address, fetch bytes, decode their meaning under the ISA, obtain operands, execute and update architectural state. A real processor can overlap work, predict branches, rename registers, decode into internal micro-operations and execute out of order while preserving the required architectural behavior. This is a conceptual order of responsibilities, not a timing diagram. Exceptions and memory ordering also constrain visible effects.

General-purpose registers hold integer values or addresses. The instruction pointer identifies the instruction location in the execution model. A stack pointer tracks the process stack position according to the ABI. Condition state can describe selected arithmetic results; other registers support vector, floating point and system operations. Architectural registers are not ordinary memory locations at arbitrary user-chosen addresses. Physical register renaming is an implementation choice hidden behind the ISA.

Suppose a C function returns a+b. With operands available in registers, the compiler may emit an addition, or load a memory operand first. It can fold constants, eliminate unused work, inline functions or transform control flow. Thus inspecting a tiny unoptimized function is a useful teaching experiment, not evidence that production binaries always use those instructions.

## x86-64, ARM64 and the architecture boundary

The ISA is the external machine contract; microarchitecture implements it using structures such as caches, execution units, pipelines and predictors. Two CPUs implementing compatible ISA features can run the same instructions at very different speeds. Cache size and clock frequency do not by themselves determine binary compatibility.

x86-64 uses variable-length instruction encodings, with registers including RAX, RBX, RCX, RDX, RSP and RIP. AArch64 A64 instructions have fixed 32-bit encodings; X0–X30 are general-purpose 64-bit registers, with W0–W30 as their low 32-bit views. SP and the zero register have special handling in applicable encodings. The following schematic examples assume operands are already loaded; they are not claimed compiler observations.

| Aspect | x86-64 | AArch64 |
| --- | --- | --- |
| Addition example | add rax, rbx (Intel syntax) | add x0, x0, x1 |
| Operand meaning | destination also serves as input | separate named destination and inputs |
| Linux architecture labels | x86_64 / amd64 | aarch64 / arm64 |
| Encoding width | variable | fixed 32 bits for A64 |

Neither instruction form establishes which processor is faster. An ABI determines conventions such as argument passing, return values, object format and interfaces. OS/runtime compatibility, dynamic dependencies and required CPU extensions matter beyond basic instruction compatibility.

```component
isa-comparison
```

### Loading an executable

An ELF header identifies object class, encoding and intended machine. Its e_machine field is distinct from EI_CLASS (32/64-bit object format) and EI_DATA (object byte order). A 64-bit little-endian ELF is not necessarily x86-64. An x86-64 Linux kernel ordinarily cannot execute ARM64 machine instructions natively. Suitable user-mode emulation with compatible runtime libraries can be configured explicitly, but that is not native execution.

An executable-format error can result from unsupported format or architecture, among other reasons. Scripts may fail due to interpreter path or line endings; a dynamically linked ELF may request a missing interpreter; an otherwise compatible executable may use an unavailable CPU extension. Compare uname -m, file, readelf -h, and package/image metadata; readelf -l can show the requested interpreter. Inspect untrusted binaries without executing them, and execute only the program you compiled in the authorized lab.

Containers share the host kernel and are not inherently ISA emulators. A multi-platform image index can refer to architecture-specific images. Selecting an appropriate image is separate from making foreign machine code runnable. In Kubernetes, node architecture labels and image metadata are clues; inspect the actual executable and node capabilities. Restart policies and tolerations do not translate instruction encodings. F02 will study why compatible instructions can have different performance due to caching, pipelines and execution resources.

## Guided and independent practice

Open Practice for a pinned, offline disposable Linux guest workflow. First derive a prefix mask and both byte interpretations by hand. Run the synthetic decoder, compile the small C program, inspect the ELF header and disassemble the locally compiled function. Compare the observed machine with the guest's uname output, and record tool versions.

```component
practice
```

No sample here is represented as observed guest evidence. CI schema/renderer checks, simulation predictions, synthetic JSON and actual authorized lab evidence are separate. The independent exercise uses a new header and prefix. Calculate values without hints, then submit the helper output and explain the wrong-order interpretation. Demonstrate rejection of incomplete headers. Review the rubric and only then reveal the worked solution.

## Troubleshooting impossible lengths

The Incident activity presents a synthetic service failure. Before revealing the answer, compare the producer and consumer bytes, the declared protocol, actual payload length and two independent examples. Ask which hypothesis predicts the exact values, not just a generic mismatch.

If buffers differ, investigate transport or recording. If a field starts at another offset, investigate format version and parser structure. If exact swapped values recur at known offsets, consider byte order. Verify the narrowly scoped decoder correction against both original vectors, a short header and a mismatch between declared and actual payload length. Do not disable bounds checks to make the symptoms disappear.

```component
incident
```

RCA template: symptom; affected versions and scope; known input; expected semantics; actual observation; competing explanations; discriminating experiment; confirmed mechanism; scoped correction; verification; regression test; recurrence prevention. Synthetic evidence is not a real outage.

## Mastery and transfer

Use the Study questions for free-response retrieval, numeric predictions, comparison and design. Answer independently and record confidence before revealing solutions. Explain which observation would revise your model. The fixed adaptive review schedule revisits concepts; try new prefixes, byte vectors and executable metadata on later reviews instead of memorizing answers.

```component
teach
```

Explain to a colleague why 00 50 and 50 00 mean different integers in the same decoder, why C3 A9 is not encrypted, and why an ARM64 binary ordinarily cannot execute natively on x86-64. Include a practical demonstration and safe cleanup. Connect encoding, hardware compatibility and protocol semantics rather than treating them as one mechanism. This draft cannot establish mastery without editorial and actual practical evidence.

Further reading: RFC 791 Appendix B; RFC 4632 section 3.1; RFC 3629 sections 3–4; Linux byteorder(3) and elf(5); GNU Binutils objdump documentation; Intel software developer manuals and Arm architecture documentation; Python Built-in Types. Source editions and the status of example execution are recorded in the lesson metadata.
