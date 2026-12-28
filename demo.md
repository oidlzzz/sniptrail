# 计算购物车总价

下面的示例以分为单位。购物车里有两件单价 150 分的铅笔和一本 450 分的笔记本。

```mbt run
fn main {
  let total = 2 * 150 + 450
  println(total)
}
```
```stdout
750
```

只作说明的表达式可以保留普通语言标签，检查工具会跳过。

```mbt
let total = sum(prices)
```

第二段程序使用相同的变量名，在独立文件中运行。

~~~moonbit run
fn main {
  let total = 2 * 150 + 450
  println("应付 \{total} 分")
}
~~~
~~~stdout
应付 750 分
~~~
