/**
 * Aleo ZK Vault — Mock SDK Module
 * Simulates interactions with the Aleo blockchain and zero-knowledge proofs.
 */

export interface AleoAccount {
  privateKey: string;
  viewKey: string;
  address: string;
}

export interface ZkRecord {
  id: string;
  owner: string;
  microcredits: number;
  isSpent: boolean;
  visibility: 'private';
}

// Generate a mock Aleo account
export function generateAccount(): AleoAccount {
  const hex = () => Math.random().toString(16).slice(2, 10);
  return {
    privateKey: `APrivateKey1zkp${hex()}${hex()}${hex()}...`,
    viewKey: `AViewKey1${hex()}${hex()}...`,
    address: `aleo1${hex()}${hex()}xzkp...`,
  };
}

// Mock local storage for records
let mockRecords: ZkRecord[] = [];

// Simulate deploying or checking the vault program
export async function initializeVaultProgram(): Promise<boolean> {
  await new Promise((r) => setTimeout(r, 1200)); // Simulate network
  return true;
}

// Simulate depositing to the vault (minting a private record)
export async function deposit(account: AleoAccount, amount: number): Promise<string> {
  await new Promise((r) => setTimeout(r, 1500)); // Simulate proving time
  
  const recordId = `record1${Math.random().toString(16).slice(2, 10)}`;
  mockRecords.push({
    id: recordId,
    owner: account.address,
    microcredits: amount * 1_000_000, // Convert to microcredits
    isSpent: false,
    visibility: 'private',
  });
  
  return `at1${Math.random().toString(16).slice(2, 14)}`; // Mock tx id
}

// Get total unspent private balance
export async function getPrivateBalance(address: string): Promise<number> {
  await new Promise((r) => setTimeout(r, 500));
  const unspent = mockRecords.filter((r) => r.owner === address && !r.isSpent);
  const totalMicrocredits = unspent.reduce((acc, r) => acc + r.microcredits, 0);
  return totalMicrocredits / 1_000_000;
}

// Simulate ZK withdraw (consuming records and generating new ones)
export async function withdrawZk(
  account: AleoAccount,
  amount: number,
  onProgress?: (step: string) => void
): Promise<{ txId: string; proofGenerated: boolean }> {
  const amountMicrocredits = amount * 1_000_000;
  
  const unspent = mockRecords.filter((r) => r.owner === account.address && !r.isSpent);
  const totalAvailable = unspent.reduce((acc, r) => acc + r.microcredits, 0);
  
  if (totalAvailable < amountMicrocredits) {
    throw new Error('Insufficient private balance');
  }

  // Simulate ZK proof generation pipeline
  if (onProgress) onProgress('Synthesizing circuit...');
  await new Promise((r) => setTimeout(r, 800));
  
  if (onProgress) onProgress('Generating zero-knowledge proof...');
  await new Promise((r) => setTimeout(r, 1500));
  
  if (onProgress) onProgress('Broadcasting transaction to Aleo Network...');
  await new Promise((r) => setTimeout(r, 1200));

  // Mark all used records as spent
  let amountToSpend = amountMicrocredits;
  for (const r of unspent) {
    if (amountToSpend <= 0) break;
    r.isSpent = true;
    amountToSpend -= r.microcredits;
  }
  
  // Mint change record if needed
  if (amountToSpend < 0) {
    mockRecords.push({
      id: `record1${Math.random().toString(16).slice(2, 10)}`,
      owner: account.address,
      microcredits: Math.abs(amountToSpend),
      isSpent: false,
      visibility: 'private',
    });
  }

  if (onProgress) onProgress('Transaction confirmed!');

  return {
    txId: `at1${Math.random().toString(16).slice(2, 14)}`,
    proofGenerated: true,
  };
}

export function getMockRecords(): ZkRecord[] {
  return mockRecords;
}
