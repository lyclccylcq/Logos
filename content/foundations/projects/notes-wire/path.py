"""Two routes on paper. No packets or queries leave the program."""
from ipaddress import ip_address, ip_interface


host = ip_interface("192.0.2.10/24")
gateway = ip_address("192.0.2.1")


def next_hop(destination):
    if destination in host.network:
        return destination
    return gateway


for text in ["192.0.2.20", "198.51.100.8", "192.0.3.20"]:
    target = ip_address(text)
    print("IP", target, "link", next_hop(target))

assert next_hop(ip_address("192.0.2.20")) == ip_address("192.0.2.20")
assert next_hop(ip_address("198.51.100.8")) == gateway
assert next_hop(ip_address("192.0.3.20")) == gateway
