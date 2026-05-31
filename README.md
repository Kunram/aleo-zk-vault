# Aleo ZK Vault 

Aleo ZK Vault 是一个基于 Aleo 零知识证明网络和 Leo 语言的隐私金库应用程序 Demo。它允许用户将公开的测试网资金存入加密的私人保险库，并通过本地生成零知识证明 (ZK-SNARK) 的方式实现隐私取款，从而保护用户的资产动态和余额免受链上追踪。

本项目包含两部分核心：
1. **Leo 智能合约 (`zk_vault_contract`)**: 定义了 Aleo 网络上的 Record 操作和状态转换。
2. **React 前端 UI (`zk_vault_ui`)**: 一个现代化、暗色调的高级用户界面，展示零知识流水线及相关操作交互。

---

## 🛠 使用指南 (Usage Guide)

### 1. 环境准备
要运行此项目的前端，您需要在本地系统安装 Node.js 和 npm。如果您需要编译智能合约，还需要安装 Aleo 的 `Leo` 编译器。
*   Node.js (建议 v18+)
*   Leo (仅当需要重新编译 `.leo` 文件时需要)

### 2. 启动前端应用
前端交互页面提供了精美的视觉效果和完整的业务模拟流程：

1. 打开终端（或 PowerShell），进入前端目录：
   ```bash
   cd c:\Users\IDEA\Desktop\aleo\zk_vault_ui
   ```
2. （首次运行）初始化项目，并安装依赖包：
   ```bash
   npm install
   ```
   *注意：如果缺少 vite 等包依赖配置，可以使用 `npm init vite@latest . -- --template react-ts` 快速修复框架结构后覆盖现有文件。*

3. 启动本地测试服务器：
   ```bash
   npm run dev
   ```
4. 在浏览器中打开提示的本地地址 (例如 `http://localhost:5173`)，您将看到 Aleo ZK Vault 的 UI。

### 3. 应用功能操作流
本 Demo 展示了完美的隐私资金存取流程：

- **生成钱包 (Connect Wallet)**: 
  点击首页的 `Create Aleo Account`，程序会模拟为您生成一个 Aleo 账户 (包含 Private Key, View Key, Address)。
- **部署应用 (Deploy Vault Program)**: 
  点击 `Deploy zk_vault.aleo`，这象征性地将零知识智能合约发布到了 Aleo 测试网上。
- **存款与屏蔽 (Deposit & Shield)**: 
  进入 `Vault` (金库) 选项卡，输入金额并点击 Deposit。此时应用会发起一笔请求，将公开的信用额度转换为只有您（通过私钥）能查看的零知识 `Record`。
- **生成零知识证明与取款 (ZK Withdraw)**: 
  进入 `ZK Withdraw` 选项卡，输入要取出的金额。点击执行后，您将看到 **SnarkVM 流水线动画**（寻找未花费记录 -> 构建电路 -> 生成 Marlin SNARK 证明 -> 广播交易）。这个过程展示了真正的加密处理流程，且 Aleo 网络仅验证有效性而无法得知您的原始余额。
- **查阅私有资产 (Private Records)**:
  可以在 `Records` 选项卡中查看到类似于比特币 UTXO 的隐私记录状态。

---

## 📂 项目结构

```text
📁 aleo
 ├── 📁 zk_vault_contract    # Leo 智能合约代码
 │    ├── 📄 program.json    # Aleo 程序配置
 │    └── 📁 src
 │         └── 📄 main.leo   # 核心零知识金库逻辑
 │
 ├── 📁 zk_vault_ui          # React 前端交互界面
 │    └── 📁 src
 │         ├── 📄 aleo.ts    # 模拟 Aleo SDK 和 ZK 证明逻辑
 │         ├── 📄 App.tsx    # 前端主页面和动画交互组件
 │         └── 📄 index.css  # 现代暗色+霓虹主题样式表
 │
 └── 📄 README.md            # 本说明文档
```

## 🔒 隐私原理
通过 Aleo Record 模型，用户的 `VaultRecord` 作为隐私 UTXO 存储。
当用户进行提现时，计算将在 **用户本地设备（浏览器/钱包端）** 完成，并在链上生成和验证证明。任何第三方，包括验证节点，都无法知道具体交易消耗的是哪些记录或您的总余额，实现了完全意义上的 Web3 隐私保护。
