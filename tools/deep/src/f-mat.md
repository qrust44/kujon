# Computer Networks: Study Guide

## 1. Layering

The Internet is usually described with a five-layer model. Each layer offers services to the layer above and hides the details of the layers below. **Encapsulation** is the process of wrapping data from an upper layer with the header of the current layer.

| Layer | Data unit | Example protocols |
| Application | message | HTTP, DNS, SMTP |
| Transport | segment | TCP, UDP |
| Network | packet | IP, ICMP |
| Link | frame | Ethernet, Wi-Fi |
| Physical | bit | 1000BASE-T |

A protocol defines the format and order of messages exchanged between two entities, as well as the actions taken on their transmission or receipt.

## 2. Application Layer

### 2.1 HTTP
**HTTP** is a stateless request–response protocol that runs over TCP port 80. Because the server remembers nothing about the client, websites use **cookies**, small pieces of data stored by the browser, to keep state.

Common status codes:
- 200 OK: the request succeeded
- 301 Moved Permanently: the object has a new address
- 404 Not Found: the document does not exist on this server
- 500 Internal Server Error: the server failed

### 2.2 DNS
The Domain Name System is a distributed database that translates host names to IP addresses. It was designed by Paul Mockapetris in 1983. DNS uses UDP port 53.

An **iterative query** returns the address of the next server to ask, whereas a **recursive query** asks the contacted server to obtain the answer on behalf of the client.

## 3. Transport Layer

UDP (User Datagram Protocol) is a connectionless protocol that adds only port numbers and a checksum to IP. It is used for streaming and DNS, where speed matters more than reliability.

TCP (Transmission Control Protocol) is a connection-oriented protocol that provides reliable, in-order delivery. A connection is opened by the **three-way handshake**:
1. The client sends SYN
2. The server replies with SYN-ACK
3. The client answers with ACK

**Flow control** prevents the sender from overwhelming the receiver's buffer. **Congestion control** prevents the sender from overwhelming the network. Students often mix the two up in the exam.

### 3.1 Congestion control phases
Slow start: the congestion window doubles every round-trip time until it reaches a threshold.
Congestion avoidance: the window grows by one segment per round-trip time.
Fast retransmit: three duplicate ACKs trigger an immediate retransmission.

## 4. Network Layer

A router forwards packets according to the longest matching prefix in its forwarding table. **Forwarding** moves a packet from an input port to the right output port. **Routing** determines the whole path a packet takes from source to destination.

An IPv4 address has 32 bits, an IPv6 address has 128 bits. A subnet is a group of interfaces that can reach each other without passing through a router. Network address translation (NAT) allows many devices to share a single public address.

Link-state algorithms such as Dijkstra require complete knowledge of the topology. Distance-vector algorithms such as Bellman–Ford exchange information only with neighbours and suffer from the count-to-infinity problem.

## 5. Security
- **Confidentiality** – only the sender and the intended receiver understand the message
- **Integrity** – the content has not been altered in transit
- **Authentication** – both parties can confirm each other's identity
- **Availability** – services are accessible to legitimate users

Symmetric encryption uses the same key for encryption and decryption. Public-key encryption uses a pair of keys, one public and one private. A **denial-of-service attack** makes a resource unavailable by flooding it with traffic.

## References
Kurose, J. F., & Ross, K. W. (2021). Computer Networking: A Top-Down Approach (8th ed.). Pearson.
