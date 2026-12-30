import { useState } from "react";
import { toast } from "sonner";
import type { Hex } from "viem";
import type { DemoSession } from "@/lib/account";
import type { SignedMessage } from "@/lib/demo";
import { useTranslation } from "@/lib/i18n/hooks";

type Action = "sign" | "wrap" | "pre" | "delegate" | "post" | "recover";

function errorMessage(error: unknown) {
  if (error instanceof Error && "shortMessage" in error && typeof error.shortMessage === "string") {
    return error.shortMessage;
  }
  return error instanceof Error ? error.message : "Unknown error";
}

// Defer the signing and RPC code until the first interactive step.
const loadDemo = () => import("@/lib/account");

export function useDemo() {
  const { t } = useTranslation();
  const messages = t.demo.toast;
  const [message, setMessage] = useState("Hello ERC-8010!");
  const [signed, setSigned] = useState<SignedMessage | null>(null);
  const [session, setSession] = useState<DemoSession | null>(null);
  const proof = session?.proof;
  const [pending, setPending] = useState<Action | null>(null);
  const [pre, setPre] = useState<boolean | null>(null);
  const [txError, setTxError] = useState<string>();
  const [txHash, setTxHash] = useState<Hex | null>(null);
  const [confirmation, setConfirmation] = useState<{ blockNumber?: bigint }>();
  const [post, setPost] = useState<boolean | null>(null);
  const [ecdsa, setEcdsa] = useState<boolean | null>(null);
  const confirmed = !!confirmation;
  const complete = pre === true && post === true && ecdsa === true;
  const currentStep = confirmed ? 5 : pre ? 4 : proof ? 3 : signed ? 2 : 1;

  async function run(action: Action, operation: () => Promise<void>) {
    if (pending) return;
    setPending(action);
    try {
      await operation();
    } catch (error) {
      const format = {
        sign: messages.signingFailed,
        wrap: messages.wrappingFailed,
        pre: messages.verificationError,
        delegate: messages.delegationFailed,
        post: messages.verificationError,
        recover: messages.ecdsaError,
      };
      const detail = errorMessage(error);
      if (action === "pre") setPre(false);
      if (action === "delegate") setTxError(detail);
      if (action === "recover") setEcdsa(false);
      toast.error(format[action](detail));
    } finally {
      setPending(null);
    }
  }

  function sign() {
    if (currentStep !== 1) return;
    return run("sign", async () => {
      const demo = await loadDemo();
      setSigned(await demo.signMessage(message));
      toast.success(messages.messageSigned);
    });
  }

  function wrap() {
    if (!signed || proof) return;
    return run("wrap", async () => {
      const demo = await loadDemo();
      setSession(await demo.wrap(signed));
      // The signed authorization suffices for every remaining step.
      setSigned(null);
      toast.success(messages.signatureWrapped);
    });
  }

  function verifyPre() {
    if (!session || currentStep !== 3) return;
    return run("pre", async () => {
      setPre(null);
      const valid = await session.verify();
      setPre(valid);
      if (valid) toast.success(messages.verifiedSimulation);
      else toast.error(messages.verificationFailed);
    });
  }

  async function verifyPost(session: DemoSession, block?: bigint) {
    setPending("post");
    setPost(null);
    try {
      const valid = await session.verify(block);
      setPost(valid);
      if (valid) toast.success(messages.stillValid);
      else toast.error(messages.postVerifyFailed);
    } catch (error) {
      setPost(false);
      toast.error(messages.verificationError(errorMessage(error)));
    }
  }

  function delegate() {
    if (!session || currentStep !== 4) return;
    return run("delegate", async () => {
      setTxError(undefined);
      const receipt = await session.delegate(txHash, setTxHash);
      setTxHash(receipt.transactionHash);
      setConfirmation({ blockNumber: receipt.blockNumber });
      toast.success(messages.delegationExecuted);
      await verifyPost(session, receipt.blockNumber);
    });
  }

  function retryPost() {
    if (session && confirmation) {
      return run("post", () => verifyPost(session, confirmation.blockNumber));
    }
  }

  function recover() {
    if (!proof || !confirmed) return;
    return run("recover", async () => {
      const demo = await loadDemo();
      const { valid } = await demo.verifyEcdsaRecovery({
        hash: proof.hash,
        signature: proof.innerSignature,
        expectedAddress: proof.address,
      });
      setEcdsa(valid);
      if (valid) toast.success(messages.ecdsaVerified);
      else toast.error(messages.ecdsaFailed);
    });
  }

  return {
    currentStep,
    complete,
    message,
    setMessage,
    pending,
    innerSig: proof?.innerSignature ?? signed?.innerSignature,
    authorization: proof?.authorization,
    wrappedSig: proof?.wrappedSignature,
    address: proof?.address ?? signed?.account.address,
    pre,
    post,
    ecdsa,
    txHash,
    txError,
    confirmed,
    sign,
    wrap,
    verifyPre,
    delegate,
    retryPost,
    recover,
  };
}
