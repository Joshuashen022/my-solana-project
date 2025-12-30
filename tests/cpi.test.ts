import type { Program } from '@coral-xyz/anchor';
import * as anchor from '@coral-xyz/anchor';
import { MyProject } from "../target/types/my_project";
import type { Lever } from '../target/types/lever';

describe.skip('cpi', () => {
    const provider = anchor.AnchorProvider.env();
    anchor.setProvider(provider);

    const hand = anchor.workspace.MyProject as Program<MyProject>;
    const lever = anchor.workspace.Lever as Program<Lever>;

    // Generate a new keypair for the power account
    const powerAccount = new anchor.web3.Keypair();

    it('Initialize the lever!', async () => {
        await lever.methods
            .initialize()
            .accounts({
                power: powerAccount.publicKey,
                user: provider.wallet.publicKey,
            })
            .signers([powerAccount])
            .rpc();
    });

    it('Pull the lever!', async () => {
        await hand.methods
            .pullLever('Chris')
            .accounts({
                power: powerAccount.publicKey,
            })
            .rpc();
    });

    it('Pull it again!', async () => {
        await hand.methods
            .pullLever('Ashley')
            .accounts({
                power: powerAccount.publicKey,
            })
            .rpc();
    });
});