import React, { useState, useCallback, useEffect } from 'react';
import {
  generateAccount,
  initializeVaultProgram,
  deposit,
  getPrivateBalance,
  withdrawZk,
  getMockRecords,
  type AleoAccount,
  type ZkRecord
} from './aleo';

type Tab = 'dashboard' | 'vault' | 'withdraw' | 'records';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [account, setAccount] = useState<AleoAccount | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [vaultInitialized, setVaultInitialized] = useState(false);
  
  const [depositAmount, setDepositAmount] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('');
  
  const [privateBalance, setPrivateBalance] = useState<number>(0);
  const [records, setRecords] = useState<ZkRecord[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [lastTxId, setLastTxId] = useState<string | null>(null);

  // ZK Proof pipeline steps
  type StepStatus = 'pending' | 'active' | 'done' | 'error';
  interface SignStep { label: string; detail: string; status: StepStatus; icon: string; }
  const [zkSteps, setZkSteps] = useState<SignStep[]>([]);
  const [showPipeline, setShowPipeline] = useState(false);

  const updateStep = (index: number, updates: Partial<SignStep>) => {
    setZkSteps(prev => prev.map((s, i) => i === index ? { ...s, ...updates } : s));
  };

  const handleGenerateAccount = useCallback(async () => {
    setIsGenerating(true);
    await new Promise(r => setTimeout(r, 800));
    setAccount(generateAccount());
    setIsGenerating(false);
  }, []);

  const refreshData = useCallback(async () => {
    if (!account) return;
    const bal = await getPrivateBalance(account.address);
    setPrivateBalance(bal);
    setRecords([...getMockRecords()]);
  }, [account]);

  const handleInitVault = useCallback(async () => {
    setIsLoading(true);
    await initializeVaultProgram();
    setVaultInitialized(true);
    setActiveTab('vault');
    setIsLoading(false);
  }, []);

  const handleDeposit = useCallback(async () => {
    const amt = parseFloat(depositAmount);
    if (!amt || amt <= 0 || !account) return;
    setIsLoading(true);
    try {
      const txid = await deposit(account, amt);
      setLastTxId(txid);
      setDepositAmount('');
      await refreshData();
    } catch (err: any) { alert(err.message); }
    setIsLoading(false);
  }, [depositAmount, account, refreshData]);

  const handleWithdraw = useCallback(async () => {
    const amt = parseFloat(withdrawAmount);
    if (!amt || amt <= 0 || !account || !vaultInitialized) return;
    if (amt > privateBalance) { alert('Insufficient private balance'); return; }

    setShowPipeline(true);
    setZkSteps([
      { label: 'Select Records', detail: 'Finding unspent private records...', status: 'pending', icon: '🔍' },
      { label: 'Synthesize Circuit', detail: 'Building R1CS for zk_vault.aleo...', status: 'pending', icon: '⚙️' },
      { label: 'Generate Proof', detail: 'Computing Marlin ZK-SNARK...', status: 'pending', icon: '🛡️' },
      { label: 'Broadcast TX', detail: 'Sending zero-knowledge proof to Aleo Network...', status: 'pending', icon: '📡' },
      { label: 'Confirmed', detail: 'Withdrawal successful', status: 'pending', icon: '✅' },
    ]);
    setIsLoading(true);

    try {
      // Step 0
      updateStep(0, { status: 'active' });
      await new Promise(r => setTimeout(r, 400));
      updateStep(0, { status: 'done', detail: 'Selected required records' });

      // Step 1 -> 3
      let currentStepIndex = 1;
      const txRes = await withdrawZk(account, amt, (stepMsg) => {
        if (stepMsg.includes('Synthesizing')) {
          updateStep(1, { status: 'active' });
        } else if (stepMsg.includes('Generating')) {
          updateStep(1, { status: 'done', detail: 'Circuit synthesized' });
          updateStep(2, { status: 'active' });
        } else if (stepMsg.includes('Broadcasting')) {
          updateStep(2, { status: 'done', detail: 'ZK Proof generated (312 bytes)' });
          updateStep(3, { status: 'active' });
        }
      });

      updateStep(3, { status: 'done', detail: `TX ID: ${txRes.txId}` });
      updateStep(4, { status: 'done', detail: `Withdrawn ${amt} Credits publicly` });
      
      setLastTxId(txRes.txId);
      setWithdrawAmount('');
      await refreshData();
    } catch (err: any) {
      setZkSteps(prev => prev.map(s => s.status === 'active' ? { ...s, status: 'error', detail: err.message } : s));
    }
    setIsLoading(false);
  }, [withdrawAmount, account, privateBalance, vaultInitialized, refreshData]);

  const tabs: [Tab, string][] = [
    ['dashboard', '📊 Dashboard'],
    ['vault', '🏦 Vault'],
    ['withdraw', '🛡️ ZK Withdraw'],
    ['records', '📁 Private Records'],
  ];

  return (
    <div className="app-container">
      <header className="header">
        <div className="header-brand">
          <div className="header-logo">A</div>
          <div>
            <div className="header-title">Aleo ZK Vault</div>
            <div className="header-subtitle">Zero-Knowledge Asset Privacy</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span className="header-badge">Aleo Testnet</span>
          {account ? (
            <button className="btn btn-secondary btn-sm" onClick={() => setAccount(null)}>
              {account.address.slice(0, 8)}...
            </button>
          ) : (
            <button className="btn btn-primary btn-sm" onClick={handleGenerateAccount}>Connect Wallet</button>
          )}
        </div>
      </header>

      <section className="hero slide-up">
        <div className="zk-shield">
          <div className="ring"></div><div className="ring"></div><div className="ring"></div><div className="core"></div>
        </div>
        <h1>Fully Private Asset Vault<br/>Powered by Aleo</h1>
        <p>
          Deposit public credits into a private record-based vault. Withdrawals are processed using Zero-Knowledge proofs, keeping your activity and balances completely confidential.
        </p>
      </section>

      <div className="stat-grid fade-in">
        <div className="stat-card">
          <div className="stat-value green">{account ? privateBalance.toFixed(2) : '—'}</div>
          <div className="stat-label">Private Balance (Credits)</div>
        </div>
        <div className="stat-card">
          <div className="stat-value cyan">{records.filter(r => !r.isSpent).length}</div>
          <div className="stat-label">Active Records</div>
        </div>
        <div className="stat-card">
          <div className={`stat-value ${vaultInitialized ? 'green' : 'pink'}`}>
            {vaultInitialized ? '🟢 SECURE' : '—'}
          </div>
          <div className="stat-label">Vault Status</div>
        </div>
      </div>

      {(!account || !vaultInitialized) && (
        <div className="card" style={{ marginBottom: '32px', borderColor: 'rgba(0,255,136,0.4)' }}>
          <div className="card-header">
            <div className="card-icon green">⚡</div>
            <div>
              <div className="card-title">Setup ZK Vault</div>
              <div className="card-description">Complete setup to encrypt your assets</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <div className={`flow-step ${account ? 'done' : 'active'}`}>
              {account ? '✓' : '1.'} Generate Account
            </div>
            <span className="flow-arrow">→</span>
            <div className={`flow-step ${vaultInitialized ? 'done' : account ? 'active' : 'pending'}`}>
              {vaultInitialized ? '✓' : '2.'} Deploy Vault Program
            </div>
          </div>
          <div style={{ marginTop: '20px', display: 'flex', gap: '12px' }}>
            {!account && (
              <button className="btn btn-primary" onClick={handleGenerateAccount} disabled={isGenerating}>
                {isGenerating ? '⏳ Generating Keys...' : '🔑 Create Aleo Account'}
              </button>
            )}
            {account && !vaultInitialized && (
              <button className="btn btn-primary" onClick={handleInitVault} disabled={isLoading}>
                🏦 Deploy zk_vault.aleo
              </button>
            )}
          </div>
        </div>
      )}

      <div className="tabs">
        {tabs.map(([id, label]) => (
          <button key={id} className={`tab ${activeTab === id ? 'active' : ''}`} onClick={() => setActiveTab(id)}>{label}</button>
        ))}
      </div>

      {/* Vault Tab */}
      {activeTab === 'vault' && (
        <div className="fade-in">
          {!vaultInitialized ? (
            <div className="card" style={{ textAlign: 'center', padding: '60px 24px' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🏦</div>
              <div style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '8px' }}>Vault Not Initialized</div>
              <div style={{ color: 'var(--text-muted)', marginBottom: '24px' }}>Complete the setup steps above first.</div>
            </div>
          ) : (
            <div className="grid-2">
              <div className="card">
                <div className="card-header">
                  <div className="card-icon green">📥</div>
                  <div>
                    <div className="card-title">Shield Funds (Deposit)</div>
                    <div className="card-description">Convert public credits to private records</div>
                  </div>
                </div>
                <div style={{ marginBottom: '16px' }}>
                  <div className="stat-label" style={{ marginBottom: '8px' }}>Amount (Aleo Credits)</div>
                  <input className="textarea" style={{ minHeight: 'auto', height: '44px' }} type="number" step="0.01" min="0"
                    placeholder="0.00" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} />
                </div>
                <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleDeposit}
                  disabled={!depositAmount || parseFloat(depositAmount) <= 0 || isLoading}>
                  📥 Deposit & Shield
                </button>
                {lastTxId && (
                  <div style={{ marginTop: '12px', fontSize: '0.8rem', color: 'var(--accent-cyan)' }}>
                    Last TX: {lastTxId}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Withdraw Tab */}
      {activeTab === 'withdraw' && (
        <div className="fade-in">
          <div className="card">
            <div className="card-header">
              <div className="card-icon purple">🛡️</div>
              <div>
                <div className="card-title">Zero-Knowledge Withdrawal</div>
                <div className="card-description">
                  Generate a ZK proof locally to consume records
                </div>
              </div>
            </div>

            {!vaultInitialized ? (
              <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                Initialize vault first.
              </div>
            ) : (
              <>
                <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius-sm)', padding: '12px', marginBottom: '20px', fontSize: '0.8rem' }}>
                  <strong style={{ color: 'var(--accent-green)' }}>🔒 Privacy Guaranteed:</strong>
                  <span style={{ color: 'var(--text-secondary)' }}> Your browser will compute a ZK-SNARK proof locally. The Aleo network verifies the proof without ever learning which private records were spent.</span>
                </div>
                <div style={{ marginBottom: '16px' }}>
                  <div className="stat-label" style={{ marginBottom: '8px' }}>Amount to Unshield — Private Available: {privateBalance}</div>
                  <input className="textarea" style={{ minHeight: 'auto', height: '44px' }} type="number" step="0.01" min="0"
                    placeholder="0.00" value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} />
                </div>
                <button className="btn btn-primary btn-lg" style={{ width: '100%' }} onClick={handleWithdraw}
                  disabled={isLoading || !withdrawAmount || parseFloat(withdrawAmount) <= 0}>
                  {isLoading ? '⏳ Computing Proof...' : '🛡️ Generate ZK Proof & Withdraw'}
                </button>

                {showPipeline && zkSteps.length > 0 && (
                  <div className="slide-up" style={{ marginTop: '24px' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '16px', color: 'var(--accent-cyan)' }}>
                      🔗 SnarkVM Pipeline
                    </div>
                    {zkSteps.map((step, i) => (
                      <div key={i} style={{
                        display: 'flex', alignItems: 'flex-start', gap: '12px', marginBottom: '4px',
                        padding: '10px 14px', borderRadius: 'var(--radius-sm)',
                        background: step.status === 'active' ? 'rgba(0,255,136,0.1)' : step.status === 'error' ? 'rgba(255,51,102,0.1)' : 'transparent',
                        borderLeft: `3px solid ${step.status === 'done' ? 'var(--accent-green)' : step.status === 'active' ? 'var(--accent-cyan)' : step.status === 'error' ? 'var(--accent-red)' : 'var(--border-color)'}`,
                        transition: 'all 0.3s ease',
                      }}>
                        <div style={{ fontSize: '1.3rem', minWidth: '28px', textAlign: 'center' }}>
                          {step.status === 'active' ? '⏳' : step.status === 'done' ? '✅' : step.status === 'error' ? '❌' : step.icon}
                        </div>
                        <div style={{ flex: 1 }}>
                          <div style={{
                            fontWeight: 600, fontSize: '0.82rem',
                            color: step.status === 'done' ? 'var(--accent-green)' : step.status === 'active' ? 'var(--accent-cyan)' : step.status === 'error' ? 'var(--accent-red)' : 'var(--text-muted)',
                          }}>
                            {step.label}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px', fontFamily: step.status === 'done' ? 'var(--font-mono)' : 'inherit' }}>
                            {step.detail}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Records Tab */}
      {activeTab === 'records' && (
        <div className="fade-in">
          <div className="card">
            <div className="card-header">
              <div className="card-icon cyan">📁</div>
              <div>
                <div className="card-title">Private Records</div>
                <div className="card-description">Your shielded UTXOs on Aleo</div>
              </div>
            </div>
            {records.length === 0 ? (
               <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
                 No records found. Deposit funds to create a private record.
               </div>
            ) : (
              <table className="info-table">
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', paddingBottom: '10px' }}>Record ID</th>
                    <th style={{ textAlign: 'center', paddingBottom: '10px' }}>Status</th>
                    <th style={{ textAlign: 'right', paddingBottom: '10px' }}>Microcredits</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map(r => (
                    <tr key={r.id}>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{r.id.slice(0, 12)}...</td>
                      <td style={{ textAlign: 'center' }}>
                        <span className={`status-badge ${!r.isSpent ? 'success' : ''}`} style={r.isSpent ? { background: 'rgba(255,255,255,0.1)' } : {}}>
                          {!r.isSpent ? 'UNSPENT' : 'SPENT'}
                        </span>
                      </td>
                      <td style={{ color: !r.isSpent ? 'var(--accent-green)' : 'var(--text-muted)' }}>{r.microcredits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Dashboard & Default info */}
      {activeTab === 'dashboard' && (
        <div className="fade-in grid-2">
           <div className="card" style={{ gridColumn: '1 / -1' }}>
             <div className="card-header">
               <div className="card-icon green">Aleo</div>
               <div>
                 <div className="card-title">Zero-Knowledge Architecture</div>
                 <div className="card-description">How your privacy is protected</div>
               </div>
             </div>
             <div style={{ background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', padding: '24px', fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.8, overflowX: 'auto' }}>
               <pre>{`
   User wants to withdraw 10 Credits from zk_vault.aleo
   ───────────────────────────────────────────────────────
   
   Step 1: Fetch unspent private Records (UTXOs)
   Step 2: Browser synthesizes circuits for zk_vault.aleo
   Step 3: Browser computes SNARK proof locally
   Step 4: Proof submitted to Aleo Network
   
   ┌────────────────────────────────────────────────────────┐
   │  Network Node verifies the proof:                      │
   │  ✅ Proof is cryptographically valid                   │
   │  ❓ Doesn't know which specific records were consumed  │
   │  ❓ Doesn't know your total balance                    │
   │                                                        │
   │  Result: Perfect privacy, fully verified on-chain.     │
   └────────────────────────────────────────────────────────┘`}</pre>
             </div>
           </div>
        </div>
      )}

    </div>
  );
}

export default App;
