import { generateKeyPairSync, sign } from "node:crypto";
import { loginMessage } from "../../shared/account.mjs";

export function testDevice() {
  const pair = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const publicKey = pair.publicKey
    .export({ type: "spki", format: "der" })
    .toString("base64url");
  return {
    publicKey,
    proof(username, { challenge }, action = "login") {
      return {
        username,
        publicKey,
        challenge,
        signature: sign("sha256", loginMessage(action, username, challenge), {
          key: pair.privateKey,
          dsaEncoding: "ieee-p1363",
        }).toString("base64url"),
      };
    },
    enroll(accounts, invite, username = invite.username) {
      return accounts.register({
        username,
        publicKey,
        inviteCode: invite.code,
      });
    },
    login(accounts, username) {
      return accounts.login(this.proof(username, accounts.devices.challenge()));
    },
  };
}
