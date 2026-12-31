from math import log
from statistics import mean, pstdev


def clipped(ratio, advantage, width=0.2):
    limited = max(1 - width, min(1 + width, ratio))
    return min(ratio * advantage, limited * advantage)


def dpo(chosen, rejected, base_chosen, base_rejected, beta=1.0):
    # Example inputs are positive probabilities of entire responses.
    margin = log(chosen / base_chosen) - log(rejected / base_rejected)
    from math import exp
    return log(1 + exp(-beta * margin))


def standardized(rewards):
    spread = pstdev(rewards)
    if spread == 0:
        return None  # Ignore the group's relative term in this demonstration.
    avg = mean(rewards)
    return [round((score - avg) / spread, 3) for score in rewards]


print("ppo", clipped(1.5, 2), clipped(1.5, -2))
print("dpo", round(dpo(0.4, 0.4, 0.4, 0.4), 4), round(dpo(0.6, 0.3, 0.4, 0.4), 4))
print("groups", standardized([1, 3, 5]), standardized([1, 1, 1]))
