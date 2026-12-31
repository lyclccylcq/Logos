"""Paper examples for single-decree Paxos and Raft. No election is started."""
from dataclasses import dataclass


def proposed_value(majority_responses, own):
    # One prepare round, three acceptors. None means nothing accepted.
    assert len(majority_responses) in (2, 3)
    accepted = [item for item in majority_responses.values() if item is not None]
    return max(accepted, key=lambda item: item[0])[1] if accepted else own


@dataclass
class Voter:
    term: int
    last_log: tuple[int, int]  # last log term, then index
    voted_for: str | None = None

    def request(self, candidate, term, last_log):
        if term < self.term:
            return False
        if term > self.term:
            self.term, self.voted_for = term, None
        if self.voted_for not in (None, candidate) or last_log < self.last_log:
            return False
        self.voted_for = candidate
        return True


def advance(current_term, committed, log_terms, matched):
    # Fixed 3-member configuration. Index 0 is a dummy. Include the leader.
    assert len(matched) == 3
    majority_index = sorted(matched)[1]
    if majority_index > committed and log_terms[majority_index] == current_term:
        return majority_index
    return committed


if __name__ == "__main__":
    old = proposed_value({"A": (4, "blue"), "B": (6, "red")}, "green")
    first = proposed_value({"A": None, "C": None}, "green")
    print("Paxos", old, first)
    assert (old, first) == ("red", "green")

    b = Voter(3, (2, 6))
    decisions = []
    for name, term, last in [("A", 3, (2, 6)), ("C", 3, (2, 7)),
                             ("C", 4, (1, 9)), ("A", 4, (2, 7))]:
        ok = b.request(name, term, last)
        decisions.append(ok)
        print("Raft", name, "term", b.term, "granted", ok, "vote", b.voted_for)
    assert decisions == [True, False, False, True]

    # A separate leader in term 4. Index 6 has already been committed.
    entries = [0, 1, 1, 1, 2, 2, 2, 2, 4]
    before = advance(4, 6, entries, [8, 7, 6])
    after = advance(4, before, entries, [8, 8, 6])
    print("commit index", before, after)
    assert (before, after) == (6, 8)
