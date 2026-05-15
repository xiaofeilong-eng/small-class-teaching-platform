import type { GradeData } from './types';
export const mathGrade2: GradeData = { subjectId: 2, gradeId: 2, edition: '北师大版下册', units: [
  { name: '第一单元 除法', lessons: [
    { name: '除法的认识', difficulty: '★★', points: [
      {name:'定义：除法——已知两个因数的积与其中一个因数，求另一个因数的运算。是乘法的逆运算',difficulty:'★★'},
      {name:'定义：平均分——每份分得同样多。除法算式：被除数÷除数=商。如12÷3=4表示把12平均分成3份每份4个',difficulty:'★★'},
      {name:'有余数除法：被除数÷除数=商···余数。定理：余数必须小于除数。如17÷5=3···2(因为2<5)',difficulty:'★★★'},
      {name:'除法竖式格式：先写被除数→左边写除数→上面写商→除数×商写下面→相减得余数',difficulty:'★★'},
    ]},
  ]},
  { name: '第二单元 方向与位置', lessons: [
    { name: '认识方向', difficulty: '★', points: [
      {name:'定义：四个基本方向——东(East)、南(South)、西(West)、北(North)。面向地图：上北下南左西右东',difficulty:'★'},
      {name:'方向口诀：早晨面向太阳前面是东后面是西左面是北右面是南',difficulty:'★'},
    ]},
  ]},
  { name: '第三单元 生活中的大数', lessons: [
    { name: '万以内数的认识', difficulty: '★★', points: [
      {name:'定义：计数单位——一(个)、十、百、千、万。每相邻两个计数单位之间进率是10(十进制计数法)',difficulty:'★★'},
      {name:'数位顺序表(从右起)：个位、十位、百位、千位、万位。同一个数字在不同数位上表示的数值不同',difficulty:'★★'},
      {name:'读法：从高位读起，千位是几几千百位是几几百十位是几十个位是几。中间有0读一个零末尾0不读。如3008读作"三千零八"',difficulty:'★★'},
    ]},
  ]},
  { name: '第四单元 测量', lessons: [
    { name: '长度单位', difficulty: '★★', points: [
      {name:'定义：1毫米(mm)——1分硬币的厚度大约1mm；1厘米(cm)——食指指甲盖宽度大约1cm；1分米(dm)——手掌张开拇指到中指距离；1米(m)——一年级小朋友手臂张开长度；1千米(km)——学校操场2.5圈大约1km',difficulty:'★'},
      {name:'单位换算(进率)：1cm=10mm、1dm=10cm=100mm、1m=10dm=100cm=1000mm、1km=1000m。大单位→小单位乘进率、小单位→大单位除以进率',difficulty:'★★★'},
    ]},
  ]},
  { name: '第五单元 加与减', lessons: [
    { name: '三位数加减法', difficulty: '★★', points: [
      {name:'加法竖式法则：相同数位对齐→从个位加起→哪一位满10向前一位进1',difficulty:'★★'},
      {name:'减法竖式法则：相同数位对齐→从个位减起→哪一位不够减向前一位借1当10',difficulty:'★★★'},
      {name:'验算：加法用减法验算(和-一个加数=另一个加数)、减法用加法验算(差+减数=被减数)',difficulty:'★★'},
    ]},
  ]},
  { name: '第六单元 认识图形', lessons: [
    { name: '角的认识', difficulty: '★★', points: [
      {name:'定义：角——从一点引出两条射线所组成的图形。角的各部分：顶点(公共端点)、边(两条射线)',difficulty:'★★'},
      {name:'定义：直角——等于90°的角。锐角——小于90°的角。钝角——大于90°而小于180°的角。用三角板的直角比一比判断',difficulty:'★★'},
      {name:'长方形特征：对边相等、4个直角。正方形特征：四边相等、4个直角。正方形是特殊的长方形',difficulty:'★★'},
      {name:'定义：平行四边形——两组对边分别平行的四边形。对边相等、对角相等、不一定是轴对称',difficulty:'★★'},
    ]},
  ]},
  { name: '第七单元 时、分、秒', lessons: [
    { name: '认识时间单位', difficulty: '★★', points: [
      {name:'定义：时针走1大格=1小时；分针走1小格=1分钟、走1圈=60分钟；秒针走1小格=1秒、走1圈=60秒',difficulty:'★★'},
      {name:'换算：1时=60分、1分=60秒。计算经过时间=结束时刻-开始时刻(借1小时当60分)',difficulty:'★★★'},
    ]},
  ]},
  { name: '第八单元 调查与记录', lessons: [
    { name: '数据收集整理', difficulty: '★', points: [
      {name:'收集数据方法：举手、投票、画正字(一笔代表1个、写完一个正字代表5个)',difficulty:'★'},
    ]},
  ]},
]};
