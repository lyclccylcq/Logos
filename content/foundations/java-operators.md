# 算术、比较与逻辑运算符

## 用除法和余数定位

**小案例 · 算术优先级**　买 2 本每本 3 元的本子，另付 1 元。`1 + 2 * 3` 先乘后加得到 7，写成 `(1 + 2) * 3` 就会得到 9。

**小案例 · 整数商**　`14 / 4` 得到 3，表示 14 人最多可以组成三个完整的四人小组。

**小案例 · 余数定位**　`10 % 3` 得到 1，表示第 10 个号码在三人一组的分配中排在新一组的第一个。

**小案例 · 商与余数核对**　17 个球，每盒 5 个。

```java snippet
System.out.println(17 / 5 + " " + 17 % 5);
```

输出 `3 2`。整数商是装满的盒数，余数是留下的球数。

**回到三本一组**　每本书 1200 分，每三本为一组，会员每组的最后一本享受半价。收银机扫到第六本时，要先算出它在一组里的位置，再判断这位顾客能否享受折扣。中间这两个结果的类型不同，一个是数，一个是真或假。

运算符是指示程序做哪种计算的符号。`+`、`-`、`*` 分别用于加、减、乘。以正整数 7 和 3 为例，`7 / 3` 得到整数商 2，`7 % 3` 得到余数 1，表示分成两组后还剩一本。已知书的序号从 1 开始，每第三本的余数都为 0。

| 书的序号 i | i / 3 | i % 3 | i % 3 == 0 |
| ---: | ---: | ---: | --- |
| 3 | 1 | 0 | true |
| 4 | 1 | 1 | false |
| 6 | 2 | 0 | true |
| 7 | 2 | 1 | false |

## 比较表达式产生布尔值

**小案例 · 相等判断**　票上写着 9 号，看看它是不是 8 号。

```java snippet
int ticket = 9;
System.out.println(ticket == 8);
```

输出 `false`。单个等号存值，两个等号比较整数是否相等。

**小案例 · 范围比较**　要求至少 18 岁时，`18 >= 18` 是 true，`18 > 18` 是 false。边界当天是否通过取决于有没有等号。

**小案例 · 不等判断**　`int stock = 3;` 时 `stock != 0` 为真，减到 0 就变成假。它只排除零，不排除负数。

**回到第六本**　每第三本打折，第六本的序号除以 3 余 0，可以直接检查这个余数。

`int i = 6;` 把 6 赋给 i，`i == 6` 则询问 i 的值是否为 6。比较结果可以保存到 boolean 变量中。类似地，`!=` 判断不等，`<`、`>`、`<=` 和 `>=` 比较大小。要判断是否在第一组三本之内，需要同时满足 `i >= 1` 和 `i <= 3`。

## 组合多个条件

**小案例 · 逻辑与**　温度 25 度、门没关。`true && false` 得到 false，有一项不满足就不能启动。

**小案例 · 逻辑或**　同时支持刷卡和扫码，卡没带但扫码成功。`false || true` 得到 true，满足任一项即可。

**小案例 · 逻辑非**　`boolean locked = false;` 时 `!locked` 为 true。取反产生新结果，locked 仍为 false。

**小案例 · 组合条件**　必须有票，并且成年或有监护人同行。

```java snippet
boolean ticket = true, adult = false, accompanied = true;
System.out.println(ticket && (adult || accompanied));
```

输出 `true`。有人同行使括号内成立，加上有票，两道要求都满足。

**回到折扣条件**　需要同时满足会员身份和序号是 3 的倍数。非会员即使买到第三本也付原价。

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

**小案例 · 与运算短路**　每盒容量可能填成零，如何避免对零取余？

```java snippet
int size = 0;
System.out.println(size > 0 && 8 % size == 0);
```

输出 `false`。左侧已为假，右侧没有执行，所以也没有除零异常。

**小案例 · 或运算短路**　左侧通过后，右侧还会计数吗？

```java snippet
int checks = 0;
boolean ok = true || ++checks > 0;
System.out.println(checks);
```

输出 `0`。左侧已经决定结果为真，右侧没有执行。

**小案例 · 括号分组**　`true || false && false` 先算与，结果为 true。改成 `(true || false) && false` 后必须再满足最后一个条件，结果为 false。

**回到分组**　给第六本书判断优惠时，需要先确认每组本数合法。

把组的大小改成变量 group。如果 group 可能是 0，整数取余会出错。写成 `group > 0 && i % group == 0` 时，左边已经为假就不会执行右边。交换两边，保护条件来得太晚。`||` 的左边已经为真时，也不需要再读右边。

## 自检与推演

**`member && (i == 3 || i == 6)` 可以省略括号吗？** 省略后先结合的是 `&&`，普通顾客的第六本也会满足最右边的条件。用 `member = false`、`i = 6` 就能检出这处差异。下一节让程序根据条件真的改变价格。

## 延伸核对

[菜鸟教程 · Java 运算符](https://www.runoob.com/java/java-operators.html) · [Java 运算符优先级](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/operators.html)
