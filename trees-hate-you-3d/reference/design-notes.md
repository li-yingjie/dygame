# 角色与 Demo 参考

## 参考来源

- 用户提供的 Unity Windows demo：`/Users/bytedance/Downloads/trees-hate-you-win`。只读提取，未运行程序、未修改原始文件。
- 官方节目页：https://www.mgtv.com/act/2026/hhyq2026/
- 官方片段及预览图：https://w.mgtv.com/b/914227/24787198.html?lang=zh-cn
- 8 人名单：https://ent.sina.cn/2026-11-03/detail-inixnitv8639889.d.html
- 穿搭风格解读：https://www.sina.cn/news/detail/5361260264424107.html
- 王子璇户外造型，时尚芭莎转载：https://fashion.sina.cn/s/2026-11-16/detail-iniyxiqz1177823.d.html
- 户外包及服装细节：https://www.wangssgh.com/news/LD1CFEHR0518825T?id=LD1CFEHR0518825T

## 设计取舍

四组八人：许飞/厉娜、马天宇/张萌、王子璇/文吉儿、青稚/白小纯。

保留资料中可确认的风格线索：许飞深色背带裤与随性短发；厉娜浅色系与眼镜；王子璇浅绿冲锋衣、棕色背包；张萌利落户外外套；文吉儿彩色配饰与针织帽；青稚童趣上衣；白小纯日常运动休闲；马天宇浅色随性穿搭。颜色、搭配组合与部分配饰为游戏美术设计，不宣称特定期数或品牌同款。

人物以 demo 模块化模型重新组合：不同头型、发型、服装，保留骨骼蒙皮；Unity 动态眼部 shader 改为网页可直接渲染的立体五官。帽子与挂件跟随头部/躯干。

## 资产与验证

`assets/demo/parts.json`：29 个网格、25 根骨骼，约 872 KB。`tree-atlas.png`：demo 原树木贴图。未加入远程照片、节目音视频或商店美术。

UnityPy 对压缩权重的第四分量出现负残值，转换时按前 3 项归一化残值修正，并通过每顶点权重、蒙皮边界测试验证。
