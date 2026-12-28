# sniptrail

检查普通 Markdown 教程里的 MoonBit 示例。给出文档行号就能重跑对应程序，编译失败时直接定位到原文，输出不符时指出预期输出里第一处差异。

## 试跑

安装 [MoonBit 稳定版工具链](https://www.moonbitlang.com/download/) 和 Node.js 22.12+。在仓库根目录执行以下命令。无需安装 npm 依赖。

```sh
moon build --target js --release
node sniptrail.mjs --list demo.md
node sniptrail.mjs --run --compare demo.md
```

[示例教程](demo.md) 有两段可运行程序和一段仅供展示的片段。正常结果如下。

```text
demo.md:6:1 pass wasm-gc+js
demo.md:24:1 pass wasm-gc+js
2 examples, 0 failed
```

**只在信任文档内容时使用 `--run`。** 默认列出位置。执行模式会运行文档中的代码，具备本机进程权限。临时目录和超时无法提供安全沙箱。

## 写一个示例

在顶层围栏上写 `mbt run` 或 `moonbit run`。每段都须是含 `fn main` 的独立 MoonBit 程序。紧接一个 `stdout` 围栏可校验输出，两者中间不要空行。

```mbt run
fn main {
  let price = 3 * 2
  println(price)
}
```
```stdout
6
```

`stdout` 的开头和结尾围栏直接相邻，表示程序应当没有任何输出。中间留一个空行，表示程序应当输出一个空行。不写 `stdout` 围栏时，工具跳过预期输出检查。`--compare` 仍会比较两个后端的实际输出。

在本地把 [demo.md 第 12 行](demo.md#L12) 的 `750` 改为 `751`，执行 `node sniptrail.mjs --run --at=12 demo.md`。工具只跑第一段，报告 `demo.md:12:1 stdout wasm-gc expected "751", got "750"`。将数字还原即可通过。

## 命令

| 参数 | 行为 |
| --- | --- |
| `--list` | 默认模式，列出起始行，跳过没有运行标记的围栏 |
| `--run` | 在独立临时目录用 `moon run --build-only` 编译，再用 `moonrun` 或 Node.js 执行，默认使用 Wasm-GC |
| `--js` | 只使用 JavaScript 后端 |
| `--compare` | 在两个后端各执行一次，同时检查预期值和两边的输出。若两边均失败，优先报告 Wasm-GC 错误 |
| `--at=行号` | 仅限单个文件，选中代码或对应输出所在的示例。行号从 1 开始 |
| `--json` | 输出一个 JSON 对象，包含 `count`、`failures`、`invalid`、`results`。参数错误也返回这一格式。错误消息可能含实际输出，分享前请检查 |

支持多个文件路径。退出码 `0` 代表所选操作完成，`1` 表示示例执行或比对失败，`2` 表示参数或文档有误，包括找不到可运行示例。多文件中出现输入错误会优先返回 `2`。列举成功仅表示找到了示例。

## 适用范围

- 支持 UTF-8 文件（含 BOM）和 LF、CRLF、CR 换行。扫描顶层反引号或波浪号围栏，允许最多三个前导空格，保留行号。暂不解析嵌套列表、引用块和完整 CommonMark 语法。
- 样例由独立文件运行，适用于无第三方依赖的完整程序。每段示例在每个后端的编译和运行共享 20 秒时限，每次启动进程的输出缓冲限制为 1 MiB。
- 输出比较统一 CRLF 与 LF，容许程序末尾带一个换行符。额外空行和空格会影响结果。
- 适合维护普通 `.md` 文件。包内 `.mbt.md` 的文档测试可直接参考 [MoonBit 官方文档](https://docs.moonbitlang.com/en/stable/language/docs.html)。[mooncram](https://github.com/moonbit-community/mooncram) 适合测试命令行交互。[HarborCheck](https://mooncakes.io/docs/NBB2006/docproof-harbor) 提供静态示例和来源检查。

## 开发与验证

扫描、示例配对、光标定位、输出比较、跨后端检查和诊断映射均在 MoonBit 中实现。Node.js 负责命令行、文件和子进程。修改 MoonBit 代码后，需要重新构建 JS 接口。

```sh
moon fmt --check
moon check --deny-warn
moon build --deny-warn
moon test --deny-warn
moon test --target js --deny-warn
moon build --target js --release --deny-warn
node --test cli.test.mjs compare.test.mjs report.test.mjs runner.test.mjs
node sniptrail.mjs --run --compare README.md demo.md
```

项目代码和样例在 AI 编程工具辅助下编写。测试使用本仓库自带的示例和临时生成的输入。许可证见 [MIT](LICENSE)。
