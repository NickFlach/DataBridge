// zk-engage.circom
// Zero-Knowledge Engagement Verification Circuit
// 
// This circuit verifies that a user has participated in an engagement ritual
// without revealing sensitive information like exact time, location, or behavior patterns.
//
// INPUTS:
// - identityNullifier: The nullifier of the prover's identity (private)
// - identityTrapdoor: The trapdoor of the prover's identity (private)
// - merklePathIndices: The indices of the Merkle path (private)
// - merklePath: The Merkle path to the identity commitment (private)
// - merkleRoot: The Merkle root of the group (public)
// - signalHash: Hash of the engagement signal (public)
// - externalNullifier: Unique identifier for this specific engagement ritual (public)
//
// OUTPUTS:
// - nullifierHash: Prevents double-signaling for the same ritual
//
// This circuit ensures:
// 1. The prover is a member of the group (merkleRoot verification)
// 2. The prover knows the secret identity (nullifier + trapdoor)
// 3. The prover generated a valid nullifier hash
// 4. The prover participated in the engagement ritual (signalHash)
//
// Privacy guarantees:
// - Does not reveal the specific user identity
// - Does not reveal time of participation
// - Does not reveal location of participation
// - Does not reveal behavioral patterns

pragma circom 2.0.0;

include "../node_modules/circomlib/circuits/poseidon.circom";
include "../node_modules/circomlib/circuits/mux1.circom";
include "../node_modules/circomlib/circuits/bitify.circom";
include "../node_modules/circomlib/circuits/comparators.circom";

// Identity function that creates the identity commitment from
// the trapdoor and nullifier
template CalculateIdentityCommitment() {
    signal input identityTrapdoor;
    signal input identityNullifier;
    signal output out;

    component poseidon = Poseidon(2);
    poseidon.inputs[0] <== identityTrapdoor;
    poseidon.inputs[1] <== identityNullifier;
    out <== poseidon.out;
}

// Merkle tree inclusion proof verification
template MerkleTreeInclusionProof(nLevels) {
    signal input leaf;
    signal input pathIndices[nLevels];
    signal input siblings[nLevels];
    signal input root;

    component selectors[nLevels];
    component hashers[nLevels];

    signal computedPath[nLevels+1];
    computedPath[0] <== leaf;

    for (var i = 0; i < nLevels; i++) {
        selectors[i] = Mux1();
        selectors[i].c[0] <== computedPath[i];
        selectors[i].c[1] <== siblings[i];
        selectors[i].s <== pathIndices[i];

        hashers[i] = Poseidon(2);
        hashers[i].inputs[0] <== selectors[i].out[0];
        hashers[i].inputs[1] <== selectors[i].out[1];
        
        computedPath[i+1] <== hashers[i].out;
    }

    // Verify computed root matches the expected root
    root === computedPath[nLevels];
}

// Calculate nullifier hash to prevent double-signaling
template CalculateNullifierHash() {
    signal input externalNullifier;
    signal input identityNullifier;
    signal output out;

    component poseidon = Poseidon(2);
    poseidon.inputs[0] <== externalNullifier;
    poseidon.inputs[1] <== identityNullifier;
    out <== poseidon.out;
}

// Main engagement verification circuit
template ZkEngageCircuit(nLevels) {
    // Private inputs
    signal input identityNullifier;
    signal input identityTrapdoor;
    signal input merklePathIndices[nLevels];
    signal input merklePath[nLevels];
    
    // Public inputs
    signal input merkleRoot;
    signal input signalHash;
    signal input externalNullifier;
    
    // Public outputs
    signal output nullifierHash;
    
    // Calculate the identity commitment from trapdoor and nullifier
    component identityCommitmentCalculator = CalculateIdentityCommitment();
    identityCommitmentCalculator.identityTrapdoor <== identityTrapdoor;
    identityCommitmentCalculator.identityNullifier <== identityNullifier;
    
    // Verify the identity commitment is in the Merkle tree
    component inclusionProof = MerkleTreeInclusionProof(nLevels);
    inclusionProof.leaf <== identityCommitmentCalculator.out;
    inclusionProof.root <== merkleRoot;
    
    for (var i = 0; i < nLevels; i++) {
        inclusionProof.pathIndices[i] <== merklePathIndices[i];
        inclusionProof.siblings[i] <== merklePath[i];
    }
    
    // Calculate the nullifier hash to prevent double-signaling
    component nullifierHasher = CalculateNullifierHash();
    nullifierHasher.externalNullifier <== externalNullifier;
    nullifierHasher.identityNullifier <== identityNullifier;
    
    // Verify engagement signal
    component signalVerifier = Poseidon(2);
    signalVerifier.inputs[0] <== nullifierHasher.out;
    signalVerifier.inputs[1] <== merkleRoot;
    
    // The signalHash must match our computed hash
    signalHash === signalVerifier.out;
    
    // Output the nullifier hash
    nullifierHash <== nullifierHasher.out;
}

// Specify a default tree depth of 20 (supports ~1 million users)
component main {public [merkleRoot, signalHash, externalNullifier]} = ZkEngageCircuit(20);
