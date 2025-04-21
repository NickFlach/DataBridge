declare module '@semaphore-protocol/identity' {
  export class Identity {
    // Support both constructor forms
    constructor(secret?: string);
    constructor(trapdoor: string, nullifier: string);
    
    // Allow access to both method and property versions
    // (different versions of the library use different approaches)
    
    // Property access (older version)
    readonly trapdoor?: string | BigInt;
    readonly nullifier?: string | BigInt;
    readonly commitment: string | BigInt;
    
    // Method access (newer version)
    getTrapdoor?: () => string | BigInt;
    getNullifier?: () => string | BigInt;
    getCommitment?: () => string | BigInt;
    toString(): string;
  }
}

declare module '@semaphore-protocol/group' {
  export class Group {
    members: string[];
    
    constructor(depth?: number);
    
    addMember(member: string): void;
    removeMember(member: string): void;
    indexOf(member: string): number;
    setMembers(members: string[]): void;
  }
}

declare module '@semaphore-protocol/proof' {
  export function generateProof(
    identity: any, 
    group: any, 
    externalNullifier: string | number,
    signal: string
  ): Promise<any>;
  
  export function verifyProof(proof: any, publicSignals: any): Promise<boolean>;
}