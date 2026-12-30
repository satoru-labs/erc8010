import {
  parseErc8010Signature as parseViem,
  serializeErc8010Signature,
  isAddressEqual,
  isHex,
  isErc8010Signature,
  size,
  recoverAddress,
  zeroAddress,
  type Address,
  type Client,
  type Hex,
  type SignedAuthorization,
} from "viem";
import { verifyHash } from "viem/actions";
import { TRAILER_BYTES, WORD_BYTES } from "./format.ts";

export { ERC8010_MAGIC } from "./format.ts";

export type ParsedErc8010Signature = {
  innerSignature: Hex;
  authorization: SignedAuthorization;
  initTo: Address;
  initData: Hex;
};

export function wrapErc8010Signature({
  innerSignature,
  authorization,
  initTo,
  initData,
}: {
  innerSignature: Hex;
  authorization: SignedAuthorization;
  initTo?: Address;
  initData?: Hex;
}): Hex {
  return serializeErc8010Signature({
    signature: innerSignature,
    authorization,
    address: initTo,
    data: initData,
  });
}

/** Keep malformed marked payloads distinct from ordinary signatures. */
export function parseErc8010Signature(wrapped: Hex): ParsedErc8010Signature | null {
  if (!isHex(wrapped, { strict: true }) || wrapped.length % 2 !== 0) return null;
  try {
    const { signature, authorization, address, data } = parseViem(wrapped);
    if (!authorization) return null;
    // The context has six authorization words, initTo, a data offset and a length.
    const contextSize = (9 + Math.ceil(size(data ?? "0x") / WORD_BYTES)) * WORD_BYTES;
    if (
      size(wrapped) !== size(signature) + contextSize + TRAILER_BYTES ||
      !Number.isSafeInteger(authorization.chainId) ||
      !Number.isSafeInteger(authorization.nonce) ||
      (authorization.yParity !== 0 && authorization.yParity !== 1)
    )
      return null;

    return {
      innerSignature: signature,
      authorization,
      initTo: address ?? zeroAddress,
      initData: data ?? "0x",
    };
  } catch {
    return null;
  }
}

type Verification = {
  address: Address;
  hash: Hex;
  wrappedSignature: Hex;
  blockNumber?: bigint;
};

/** viem must receive the entire wrapper so a rejected ERC-1271 call cannot
 * turn into a successful bare EOA check. Keep RPC errors visible to the UI. */
export async function verifyErc8010Signature(
  client: Client,
  { address, hash, wrappedSignature, blockNumber }: Verification,
): Promise<boolean> {
  if (isErc8010Signature(wrappedSignature) && !parseErc8010Signature(wrappedSignature)) {
    return false;
  }
  return verifyHash(client, { address, hash, signature: wrappedSignature, blockNumber });
}

/** Local ECDSA comparison, independent of the contract verification result. */
export async function verifyEcdsaRecovery({
  hash,
  signature,
  expectedAddress,
}: {
  hash: Hex;
  signature: Hex;
  expectedAddress: Address;
}): Promise<{ valid: boolean; recoveredAddress: Address }> {
  const recovered = await recoverAddress({ hash, signature });
  return {
    valid: isAddressEqual(recovered, expectedAddress),
    recoveredAddress: recovered,
  };
}
