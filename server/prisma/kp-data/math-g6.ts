import type { GradeData } from './types';
export const mathGrade6: GradeData = { subjectId: 2, gradeId: 6, edition: '北师大版下册', units: [
  { name: '第一单元 圆柱与圆锥', lessons: [
    { name: '圆柱的认识与表面积', difficulty: '★★★', points: [
      {name:'定义：圆柱——以长方形的一条边为轴旋转360°形成的立体(旋转体)。特征：两个底面是完全相同的圆、侧面是曲面(展开是长方形)',difficulty:'★'},
      {name:'定理：圆柱侧面积=底面周长×高(S侧=Ch=2πrh)。圆柱表面积=侧面积+两个底面积(S表=2πrh+2πr²=2πr(h+r))',difficulty:'★★★'},
    ]},
    { name: '圆柱与圆锥的体积', difficulty: '★★★', points: [
      {name:'定理：圆柱体积=底面积×高(V柱=Sh=πr²h)——与长方体体积公式统一(V=Sh)。推导：把圆柱切拼成近似的长方体',difficulty:'★★'},
      {name:'定理：圆锥体积=等底等高圆柱体积的1/3(V锥=⅓Sh=⅓πr²h)。等底等高时V锥:V柱=1:3。实验验证：用等底等高的圆锥向圆柱倒水，倒3次正好装满',difficulty:'★★★'},
    ]},
  ]},
  { name: '第二单元 比例', lessons: [
    { name: '比例的认识与性质', difficulty: '★★', points: [
      {name:'定义：比例——表示两个比相等的式子。a:b=c:d(a和d叫外项、b和c叫内项)。比例写成分数形式：a/b=c/d',difficulty:'★★'},
      {name:'定理(比例基本性质)：在比例中两个外项的积等于两个内项的积(ad=bc)。利用此性质可以解比例(已知三项求第四项)',difficulty:'★★'},
    ]},
    { name: '比例尺', difficulty: '★★★', points: [
      {name:'定义：图上距离与实际距离的比叫比例尺。公式：图上距离:实际距离=比例尺。三种表示：数值比例尺(1:100000)、线段比例尺(画有刻度的线段)、文字比例尺("图上1cm代表实际1km")',difficulty:'★★★'},
    ]},
    { name: '图形的放大与缩小', difficulty: '★★', points: [
      {name:'图形按n:1放大→各边长度扩大n倍，形状不变(角度不变)。面积扩大n²倍，体积扩大n³倍',difficulty:'★★'},
    ]},
  ]},
  { name: '第三单元 图形的运动', lessons: [
    { name: '图形的旋转', difficulty: '★★', points: [
      {name:'旋转三要素：旋转中心(绕哪个点)、旋转方向(顺时针/逆时针)、旋转角度(90°/180°等)。对应点到旋转中心的距离相等',difficulty:'★★'},
    ]},
  ]},
  { name: '第四单元 正比例与反比例', lessons: [
    { name: '正比例', difficulty: '★★★', points: [
      {name:'定义：两种相关联的量，一种量变化另一种量也随之变化，如果这两种量中相对应的两个数的比值(商)一定，就叫正比例关系。公式：y/x=k(一定)→y=kx',difficulty:'★★★'},
      {name:'性质：正比例图像是一条经过原点的直线。常见正比例：路程÷时间=速度(一定)、总价÷数量=单价(一定)',difficulty:'★★'},
    ]},
    { name: '反比例', difficulty: '★★★', points: [
      {name:'定义：两种相关联的量，如果这两种量中相对应的两个数的积一定，就叫反比例关系。公式：xy=k(一定)→y=k/x。反比例图像是双曲线(不经过原点)',difficulty:'★★★'},
      {name:'正反比例判断口诀：商一定→正比例；积一定→反比例；和/差一定→不成比例',difficulty:'★★★'},
    ]},
  ]},
  { name: '总复习 数与代数', lessons: [
    { name: '数的认识', difficulty: '★★', points: [
      {name:'数的分类：自然数(0,1,2...)、整数(...-2,-1,0,1,2...)、分数(真分数<1、假分数≥1)、小数(有限/无限循环/无限不循环)、正数负数(0既不是正数也不是负数)',difficulty:'★★'},
      {name:'计数单位与十进制：整数和小数都采用十进制计数法。相邻两个计数单位进率是10。每4个数位为一级：个级(个十百千)、万级(万十万百万千万)、亿级',difficulty:'★'},
    ]},
    { name: '数的运算', difficulty: '★★★', points: [
      {name:'运算律：加法交换律a+b=b+a、加法结合律(a+b)+c=a+(b+c)、乘法交换律a×b=b×a、乘法结合律(a×b)×c=a×(b×c)、乘法分配律(a+b)×c=ac+bc',difficulty:'★★'},
      {name:'运算顺序：先乘除后加减、有括号先算括号里的(小括号→中括号→大括号)。同级运算从左到右',difficulty:'★★'},
    ]},
  ]},
  { name: '总复习 图形与几何', lessons: [
    { name: '图形认识与测量', difficulty: '★★', points: [
      {name:'平面图形周长公式：长方形C=2(a+b)、正方形C=4a、圆C=2πr=πd。面积公式系统：长方形S=ab→正方形S=a²→平行四边形S=ah→三角形S=ah/2→梯形S=(a+b)h/2→圆S=πr²(所有面积公式的源头是长方形面积)',difficulty:'★★★'},
      {name:'立体图形表面积与体积：长方体S=2(ab+ah+bh)V=abh、正方体S=6a²V=a³、圆柱S=2πr(h+r)V=πr²h、圆锥V=⅓πr²h',difficulty:'★★'},
    ]},
  ]},
]};
