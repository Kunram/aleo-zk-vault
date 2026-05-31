# Aleo ZK Vault

Aleo ZK Vault 是一款基于 Aleo 和 Leo 语言编写的隐私金库 Demo。核心思路是利用 Aleo 网络的原生零知识证明（ZK-SNARKs），将用户的公开资产转换为只有自己可见的隐私 Record，从而实现去中心化且抗审查的资产隐藏与存取。

项目由合约端与前端两部分组成，灵感来源于 Solana 的 Quantum Vault。

## 📦 目录结构

```text
.
├── zk_vault_contract/      # Leo 智能合约源码
│   ├── program.json        # Aleo 项目配置
│   └── src/main.leo        # 核心隐私资金逻辑 (deposit / withdraw)
├── zk_vault_ui/            # 模拟交互的 React + Vite 前端
│   ├── src/App.tsx         # 交互界面
│   ├── src/aleo.ts         # 简易 Aleo SDK 模拟层 (UTXO 状态/证明流程)
│   ├── src/index.css       # 样式配置
│   └── start_frontend.bat  # 快速启动脚本
└── README.md               # 本文档
```

## 🚀 快速启动前端

**前置要求**：需要本地有 Node.js 环境（推荐 Node v18+）。

1. 进入前端目录：
   ```bash
   cd zk_vault_ui
   ```
2. 安装依赖并启动：
   ```bash
   npm install
   npm run dev
   ```
   *(Windows 用户也可以直接双击运行 `zk_vault_ui/start_frontend.bat` 脚本一键启动)*

3. 访问终端打印出的 Local 地址（如 `http://localhost:5173`）即可预览 UI。

## 💡 工作流演示

运行前端后，你可以体验完整的 ZK 交互流程：

1. **连接/创建账户**: 点击 `Create Aleo Account`，本地会生成一组测试密钥和地址。
2. **Deposit (存入/屏蔽)**: 在 Vault 页面输入金额。这相当于调用合约的 `deposit` 动作，将公开资产转化为链上的隐私 Record（UTXO）。
3. **ZK Withdraw (提现/解除屏蔽)**: 在 Withdraw 页面输入金额并确认。
   - 此时浏览器会在本地合成电路 (Synthesize Circuit) 并计算 Marlin SNARK 证明。
   - 整个过程不会向网络暴露你消耗了哪些 Record，网络节点只负责验证证明的合法性，确保绝对隐私。

## 📜 智能合约 (Leo)

合约部分位于 `zk_vault_contract/src/main.leo`，通过 `record` 关键字定义了用户的隐私资产：
```leo
record VaultRecord {
    owner: address,
    microcredits: u64,
}
```
提现时，系统通过消耗旧记录、验证余额、找零并生成新记录的模式完成安全的状态转移。如需在真实测试网部署，请配置 Leo 编译器环境并执行 `leo run` 部署指令。

---
*Disclaimer: 本项目仅作学习和 Demo 演示用途。*
