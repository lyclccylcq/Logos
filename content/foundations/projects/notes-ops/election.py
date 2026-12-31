"""A simplified paper comparison, not a ZooKeeper implementation."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Candidate:
    server: int
    peer_epoch: int
    zxid: int
    voter: bool = True


def preference(entry):
    return entry.peer_epoch, entry.zxid, entry.server


if __name__ == "__main__":
    entries = [Candidate(1, 4, 22), Candidate(2, 4, 19),
               Candidate(3, 4, 19), Candidate(8, 4, 28, False)]
    voters = [entry for entry in entries if entry.voter]
    best = max(voters, key=preference)
    print("preferred", best.server)
    tied = max(voters[1:], key=preference)
    print("tie", tied.server)
    need = len(voters) // 2 + 1
    print("votes required", need)
    for reachable in [{1, 8}, {1, 2, 8}]:
        count = sum(entry.server in reachable for entry in voters)
        print("voters", count, "can reach majority", count >= need)
    assert best.server == 1 and tied.server == 3 and need == 2
