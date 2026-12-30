# Five-step data flow

```mermaid
sequenceDiagram
    participant U as Browser
    participant A as Fresh account
    participant V as viem
    participant E as Browser EVM or RPC
    U->>A: Sign message
    A-->>U: EIP-191 signature
    U->>A: Sign chain-specific authorization
    A-->>U: Authorization for validator
    U->>V: Serialize wrapper
    U->>V: Verify digest and wrapper
    V->>E: Simulate authorization and ERC-1271
    E-->>U: Result, with state rolled back
    U->>E: Apply sponsored type-4 transaction
    E-->>U: Execution result and delegation code
    U->>V: Verify same digest and wrapper
    V->>E: Call delegated account directly
    E-->>U: ERC-1271 result
    U->>U: Recover signer locally and compare
```

Each run generates a fresh, unfunded account. The authority has nonce zero and the payer is separate. The signed authorization in the wrapper can therefore be reused unchanged for the transaction. The signer is released from React state after wrapping.

## Browser EVM

[The browser adapter](../../lib/browser-evm.ts) loads the validator runtime code into a new Prague VM. It implements the three read methods used by the demo, `eth_chainId`, `eth_getCode` and `eth_call`. During a simulated call it checkpoints state, applies the authorization with a signed type-4 transaction, executes viem's call and reverts the checkpoint even on failure. Only step 4 commits a local transaction. Restarting creates a separate VM.

## RPC mode

[The RPC path](../../lib/demo.ts) checks the chain ID and deployed code before signing. It waits for a successful receipt and checks the complete delegation designation at that block. A hash alone leaves step 4 pending. A timeout can resume confirmation of the same hash. The post-delegation read uses the confirmed block number.

[The UI](../../app/demo/use-demo.ts) advances only after each check succeeds. The final table requires matching results from the simulation, direct ERC-1271 read and independent ECDSA recovery.
