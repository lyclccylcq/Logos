# 算术、比较与逻辑运算符

每本书 1200 分，每三本为一组，会员每组的最后一本享受半价。收银机扫到第六本时，要先算出它在一组里的位置，再判断这位顾客能否享受折扣。中间这两个结果的类型不同，一个是数，一个是真或假。

## 用除法和余数定位

运算符是指示程序做哪种计算的符号。`+`、`-`、`*` 分别用于加、减、乘。以正整数 7 和 3 为例，`7 / 3` 得到整数商 2，`7 % 3` 得到余数 1，表示分成两组后还剩一本。已知书的序号从 1 开始，每第三本的余数都为 0。

| 书的序号 i | i / 3 | i % 3 | i % 3 == 0 |
| ---: | ---: | ---: | --- |
| 3 | 1 | 0 | true |
| 4 | 1 | 1 | false |
| 6 | 2 | 0 | true |
| 7 | 2 | 1 | false |

## 比较表达式产生布尔值

`int i = 6;` 把 6 赋给 i，`i == 6` 则询问 i 的值是否为 6。比较结果可以保存到 boolean 变量中。类似地，`!=` 判断不等，`<`、`>`、`<=` 和 `>=` 比较大小。要判断是否在第一组三本之内，需要同时满足 `i >= 1` 和 `i <= 3`。

## 组合多个条件

`&&` 要求两边都成立，`||` 只要求至少一边成立，`!` 对一个布尔值取反。保存为 `DiscountRule.java`，执行 `javac DiscountRule.java` 和 `java DiscountRule`，试着按表达式的计算顺序读出结果。

```java
public class DiscountRule {
    public static void main(String[] args) {
        int i = 6;
        boolean member = true;
        boolean third = i % 3 == 0;
        boolean discount = member && third;
        System.out.println(i % 3);
        System.out.println(third);
        System.out.println(discount);
        System.out.println(!member || !third);
    }
}
```

先算 `6 % 3` 得 0，再比较 `0 == 0` 得 true。会员条件也成立，因此第三行是 true。最后一行问“不是会员，或者未到第三本吗”，两边都为假，得到 false。若只把 i 改成 4，四行输出变为 1、false、false、true。

## 短路求值与括号

把组的大小改成变量 group。如果 group 可能是 0，整数取余会出错。写成 `group > 0 && i % group == 0` 时，左边已经为假就不会执行右边。交换两边，保护条件来得太晚。`||` 的左边已经为真时，也不需要再读右边。

## 自检与推演

**`member && (i == 3 || i == 6)` 可以省略括号吗？** 省略后先结合的是 `&&`，普通顾客的第六本也会满足最右边的条件。用 `member = false`、`i = 6` 就能检出这处差异。下一节让程序根据条件真的改变价格。

## 延伸核对

[菜鸟教程 · Java 运算符](https://www.runoob.com/java/java-operators.html) · [Java 运算符优先级](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/operators.html)
