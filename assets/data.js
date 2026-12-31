/*
 * 8values original questions, scoring coefficients and 52 ideology anchors are from
 * https://github.com/8values/8values.github.io (MIT License, Copyright (c) 2020 8values).
 * The original combined Stalinism/Maoism anchor is split into two entries with revised stats.
 * Chinese translations and the 3D projection helpers are added for this project.
 * Source commit snapshot: master, downloaded 2026-12-29.
 */
window.EIGHTVALUES_3D_DATA = {
  "questions": [
    {
      "question": "比起政府的压迫，我更担心企业的压迫。",
      "original": "Oppression by corporations is more of a concern than oppression by governments.",
      "effect": {
        "econ": 10,
        "dipl": 0,
        "govt": -5,
        "scty": 0
      }
    },
    {
      "question": "政府有必要干预经济，以保护消费者。",
      "original": "It is necessary for the government to intervene in the economy to protect consumers.",
      "effect": {
        "econ": 10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "市场越自由，人民就越自由。",
      "original": "The freer the markets, the freer the people.",
      "effect": {
        "econ": -10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "保持预算平衡，比保障所有公民的福利更重要。",
      "original": "It is better to maintain a balanced budget than to ensure welfare for all citizens.",
      "effect": {
        "econ": -10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "由公共资金资助的科研，比把它交给市场更有利于人民。",
      "original": "Publicly-funded research is more beneficial to the people than leaving it to the market.",
      "effect": {
        "econ": 10,
        "dipl": 0,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "对国际贸易征收关税，对鼓励本地生产很重要。",
      "original": "Tariffs on international trade are important to encourage local production.",
      "effect": {
        "econ": 5,
        "dipl": 0,
        "govt": -10,
        "scty": 0
      }
    },
    {
      "question": "各尽所能，按需分配。",
      "original": "From each according to his ability, to each according to his needs.",
      "effect": {
        "econ": 10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "废除社会福利项目、改由私人慈善机构接手，会是最好的安排。",
      "original": "It would be best if social programs were abolished in favor of private charity.",
      "effect": {
        "econ": -10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "应该对富人增税，用来接济穷人。",
      "original": "Taxes should be increased on the rich to provide for the poor.",
      "effect": {
        "econ": 10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "继承遗产是一种正当的财富形式。",
      "original": "Inheritance is a legitimate form of wealth.",
      "effect": {
        "econ": -10,
        "dipl": 0,
        "govt": 0,
        "scty": -5
      }
    },
    {
      "question": "道路、电力等基础公用事业应当归公共所有。",
      "original": "Basic utilities like roads and electricity should be publicly owned.",
      "effect": {
        "econ": 10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "政府干预是对经济的威胁。",
      "original": "Government intervention is a threat to the economy.",
      "effect": {
        "econ": -10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "支付能力更强的人，应该获得更好的医疗服务。",
      "original": "Those with a greater ability to pay should receive better healthcare.",
      "effect": {
        "econ": -10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "优质教育是所有人的权利。",
      "original": "Quality education is a right of all people.",
      "effect": {
        "econ": 10,
        "dipl": 0,
        "govt": 0,
        "scty": 5
      }
    },
    {
      "question": "生产资料应当属于使用它们的劳动者。",
      "original": "The means of production should belong to the workers who use them.",
      "effect": {
        "econ": 10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "联合国应该被废除。",
      "original": "The United Nations should be abolished.",
      "effect": {
        "econ": 0,
        "dipl": -10,
        "govt": -5,
        "scty": 0
      }
    },
    {
      "question": "我们的国家为了自卫，往往有必要采取军事行动。",
      "original": "Military action by our nation is often necessary to protect it.",
      "effect": {
        "econ": 0,
        "dipl": -10,
        "govt": -10,
        "scty": 0
      }
    },
    {
      "question": "我支持区域联盟，例如欧盟。",
      "original": "I support regional unions, such as the European Union.",
      "effect": {
        "econ": -5,
        "dipl": 10,
        "govt": 10,
        "scty": 5
      }
    },
    {
      "question": "维护我们的国家主权很重要。",
      "original": "It is important to maintain our national sovereignty.",
      "effect": {
        "econ": 0,
        "dipl": -10,
        "govt": -5,
        "scty": 0
      }
    },
    {
      "question": "一个统一的世界政府将对人类有益。",
      "original": "A united world government would be beneficial to mankind.",
      "effect": {
        "econ": 0,
        "dipl": 10,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "维持和平关系，比增强我们的实力更重要。",
      "original": "It is more important to retain peaceful relations than to further our strength.",
      "effect": {
        "econ": 0,
        "dipl": 10,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "发动战争不需要向其他国家给出正当理由。",
      "original": "Wars do not need to be justified to other countries.",
      "effect": {
        "econ": 0,
        "dipl": -10,
        "govt": -10,
        "scty": 0
      }
    },
    {
      "question": "军费开支是在浪费钱。",
      "original": "Military spending is a waste of money.",
      "effect": {
        "econ": 0,
        "dipl": 10,
        "govt": 10,
        "scty": 0
      }
    },
    {
      "question": "国际援助是在浪费钱。",
      "original": "International aid is a waste of money.",
      "effect": {
        "econ": -5,
        "dipl": -10,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "我的国家很伟大。",
      "original": "My nation is great.",
      "effect": {
        "econ": 0,
        "dipl": -10,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "科学研究应当在国际范围内开展。",
      "original": "Research should be conducted on an international scale.",
      "effect": {
        "econ": 0,
        "dipl": 10,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "各国政府应当对国际社会负责。",
      "original": "Governments should be accountable to the international community.",
      "effect": {
        "econ": 0,
        "dipl": 10,
        "govt": 5,
        "scty": 0
      }
    },
    {
      "question": "即使是在抗议专制政府，暴力也是不可接受的。",
      "original": "Even when protesting an authoritarian government, violence is not acceptable.",
      "effect": {
        "econ": 0,
        "dipl": 5,
        "govt": -5,
        "scty": 0
      }
    },
    {
      "question": "我的宗教价值观应当尽可能广泛地传播。",
      "original": "My religious values should be spread as much as possible.",
      "effect": {
        "econ": 0,
        "dipl": -5,
        "govt": -10,
        "scty": -10
      }
    },
    {
      "question": "我们国家的价值观应当尽可能广泛地传播。",
      "original": "Our nation's values should be spread as much as possible.",
      "effect": {
        "econ": 0,
        "dipl": -10,
        "govt": -5,
        "scty": 0
      }
    },
    {
      "question": "维护法律与秩序非常重要。",
      "original": "It is very important to maintain law and order.",
      "effect": {
        "econ": 0,
        "dipl": -5,
        "govt": -10,
        "scty": -5
      }
    },
    {
      "question": "普通大众会做出糟糕的决定。",
      "original": "The general populace makes poor decisions.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -10,
        "scty": 0
      }
    },
    {
      "question": "医生协助的自杀应当合法化。",
      "original": "Physician-assisted suicide should be legal.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 10,
        "scty": 0
      }
    },
    {
      "question": "为了保护我们免受恐怖主义行为伤害，牺牲部分公民自由是必要的。",
      "original": "The sacrifice of some civil liberties is necessary to protect us from acts of terrorism.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -10,
        "scty": 0
      }
    },
    {
      "question": "在现代世界，政府监控是必要的。",
      "original": "Government surveillance is necessary in the modern world.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -10,
        "scty": 0
      }
    },
    {
      "question": "国家本身的存在，就是对我们的自由的威胁。",
      "original": "The very existence of the state is a threat to our liberty.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 10,
        "scty": 0
      }
    },
    {
      "question": "无论政治观点如何，站在自己国家一边很重要。",
      "original": "Regardless of political opinions, it is important to side with your country.",
      "effect": {
        "econ": 0,
        "dipl": -10,
        "govt": -10,
        "scty": -5
      }
    },
    {
      "question": "所有权威都应当受到质疑。",
      "original": "All authority should be questioned.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 10,
        "scty": 5
      }
    },
    {
      "question": "等级制的国家是最好的。",
      "original": "A hierarchical state is best.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -10,
        "scty": 0
      }
    },
    {
      "question": "政府遵循多数人的意见很重要，即使这种意见是错的。",
      "original": "It is important that the government follows the majority opinion, even if it is wrong.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 10,
        "scty": 0
      }
    },
    {
      "question": "领导越强势越好。",
      "original": "The stronger the leadership, the better.",
      "effect": {
        "econ": 0,
        "dipl": -10,
        "govt": -10,
        "scty": 0
      }
    },
    {
      "question": "民主不只是一种决策程序。",
      "original": "Democracy is more than a decision-making process.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 10,
        "scty": 0
      }
    },
    {
      "question": "环境监管至关重要。",
      "original": "Environmental regulations are essential.",
      "effect": {
        "econ": 5,
        "dipl": 0,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "一个更美好的世界将来自自动化、科学与技术。",
      "original": "A better world will come from automation, science, and technology.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "孩子应当接受宗教或传统价值观的教育。",
      "original": "Children should be educated in religious or traditional values.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -5,
        "scty": -10
      }
    },
    {
      "question": "传统本身没有价值。",
      "original": "Traditions are of no value on their own.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "宗教应在政府中发挥作用。",
      "original": "Religion should play a role in government.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -10,
        "scty": -10
      }
    },
    {
      "question": "教会应当和其他机构一样纳税。",
      "original": "Churches should be taxed the same way other institutions are taxed.",
      "effect": {
        "econ": 5,
        "dipl": 0,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "气候变化当前是我们生活方式的最大威胁之一。",
      "original": "Climate change is currently one of the greatest threats to our way of life.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "我们作为一个团结的世界共同应对气候变化很重要。",
      "original": "It is important that we work as a united world to combat climate change.",
      "effect": {
        "econ": 0,
        "dipl": 10,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "许多年前的社会比现在更好。",
      "original": "Society was better many years ago than it is now.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 0,
        "scty": -10
      }
    },
    {
      "question": "传承过去的传统对我们很重要。",
      "original": "It is important that we maintain the traditions of our past.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 0,
        "scty": -10
      }
    },
    {
      "question": "我们不仅要考虑自己的一生，还要为长远未来着想，这很重要。",
      "original": "It is important that we think in the long term, beyond our lifespans.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "理性比维护我们的文化更重要。",
      "original": "Reason is more important than maintaining our culture.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "毒品使用应当合法化或非罪化。",
      "original": "Drug use should be legalized or decriminalized.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 10,
        "scty": 2
      }
    },
    {
      "question": "同性婚姻应当合法。",
      "original": "Same-sex marriage should be legal.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 10,
        "scty": 10
      }
    },
    {
      "question": "没有任何文化比另一种文化更优越。",
      "original": "No cultures are superior to others.",
      "effect": {
        "econ": 0,
        "dipl": 10,
        "govt": 5,
        "scty": 10
      }
    },
    {
      "question": "婚外性行为是不道德的。",
      "original": "Sex outside marriage is immoral.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -5,
        "scty": -10
      }
    },
    {
      "question": "如果我们接纳移民，他们融入我们的文化就很重要。",
      "original": "If we accept migrants at all, it is important that they assimilate into our culture.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -5,
        "scty": -10
      }
    },
    {
      "question": "在大多数或所有情况下，堕胎都应当被禁止。",
      "original": "Abortion should be prohibited in most or all cases.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -10,
        "scty": -10
      }
    },
    {
      "question": "没有正当理由的人，应当被禁止拥有枪支。",
      "original": "Gun ownership should be prohibited for those without a valid reason.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -10,
        "scty": 0
      }
    },
    {
      "question": "我支持单一支付方、覆盖全民的医疗保障制度。",
      "original": "I support single-payer, universal healthcare.",
      "effect": {
        "econ": 10,
        "dipl": 0,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "卖淫应当是非法的。",
      "original": "Prostitution should be illegal.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": -10,
        "scty": -10
      }
    },
    {
      "question": "维护家庭价值观至关重要。",
      "original": "Maintaining family values is essential.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 0,
        "scty": -10
      }
    },
    {
      "question": "不惜一切代价追求进步是危险的。",
      "original": "To chase progress at all costs is dangerous.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 0,
        "scty": -10
      }
    },
    {
      "question": "基因改造是造福人类的力量，即便用在人身上也是如此。",
      "original": "Genetic modification is a force for good, even on humans.",
      "effect": {
        "econ": 0,
        "dipl": 0,
        "govt": 0,
        "scty": 10
      }
    },
    {
      "question": "我们应当向移民开放边境。",
      "original": "We should open our borders to immigration.",
      "effect": {
        "econ": 0,
        "dipl": 10,
        "govt": 10,
        "scty": 0
      }
    },
    {
      "question": "政府应当像关心本国公民一样关心外国人。",
      "original": "Governments should be as concerned about foreigners as they are about their own citizens.",
      "effect": {
        "econ": 0,
        "dipl": 10,
        "govt": 0,
        "scty": 0
      }
    },
    {
      "question": "所有人——无论文化、性取向等因素——都应当受到平等对待。",
      "original": "All people - regardless of factors like culture or sexuality - should be treated equally.",
      "effect": {
        "econ": 10,
        "dipl": 10,
        "govt": 10,
        "scty": 10
      }
    },
    {
      "question": "把自己群体的目标置于所有其他人之上，很重要。",
      "original": "It is important that we further my group's goals above all others.",
      "effect": {
        "econ": -10,
        "dipl": -10,
        "govt": -10,
        "scty": -10
      }
    }
  ],
  "ideologies": [
    {
      "name": "Anarcho-Communism",
      "zh": "无政府共产主义",
      "stats": {
        "econ": 100,
        "dipl": 50,
        "govt": 100,
        "scty": 90
      }
    },
    {
      "name": "Libertarian Communism",
      "zh": "自由意志共产主义",
      "stats": {
        "econ": 100,
        "dipl": 70,
        "govt": 80,
        "scty": 80
      }
    },
    {
      "name": "Trotskyism",
      "zh": "托洛茨基主义",
      "stats": {
        "econ": 100,
        "dipl": 100,
        "govt": 60,
        "scty": 80
      }
    },
    {
      "name": "Marxism",
      "zh": "马克思主义",
      "stats": {
        "econ": 100,
        "dipl": 70,
        "govt": 40,
        "scty": 80
      }
    },
    {
      "name": "De Leonism",
      "zh": "德莱昂主义",
      "stats": {
        "econ": 100,
        "dipl": 30,
        "govt": 30,
        "scty": 80
      }
    },
    {
      "name": "Leninism",
      "zh": "列宁主义",
      "stats": {
        "econ": 100,
        "dipl": 40,
        "govt": 20,
        "scty": 70
      }
    },
    {
      "name": "Stalinism",
      "zh": "斯大林主义",
      "stats": {
        "econ": 100,
        "dipl": 30,
        "govt": 5,
        "scty": 55
      }
    },
    {
      "name": "Maoism",
      "zh": "毛主义",
      "stats": {
        "econ": 95,
        "dipl": 60,
        "govt": 20,
        "scty": 75
      }
    },
    {
      "name": "Religious Communism",
      "zh": "宗教共产主义",
      "stats": {
        "econ": 100,
        "dipl": 50,
        "govt": 30,
        "scty": 30
      }
    },
    {
      "name": "State Socialism",
      "zh": "国有社会主义",
      "stats": {
        "econ": 80,
        "dipl": 30,
        "govt": 30,
        "scty": 70
      }
    },
    {
      "name": "Theocratic Socialism",
      "zh": "神权社会主义",
      "stats": {
        "econ": 80,
        "dipl": 50,
        "govt": 30,
        "scty": 20
      }
    },
    {
      "name": "Religious Socialism",
      "zh": "宗教社会主义",
      "stats": {
        "econ": 80,
        "dipl": 50,
        "govt": 70,
        "scty": 20
      }
    },
    {
      "name": "Democratic Socialism",
      "zh": "民主社会主义",
      "stats": {
        "econ": 80,
        "dipl": 50,
        "govt": 50,
        "scty": 80
      }
    },
    {
      "name": "Revolutionary Socialism",
      "zh": "革命社会主义",
      "stats": {
        "econ": 80,
        "dipl": 20,
        "govt": 50,
        "scty": 70
      }
    },
    {
      "name": "Libertarian Socialism",
      "zh": "自由意志社会主义",
      "stats": {
        "econ": 80,
        "dipl": 80,
        "govt": 80,
        "scty": 80
      }
    },
    {
      "name": "Anarcho-Syndicalism",
      "zh": "无政府工团主义",
      "stats": {
        "econ": 80,
        "dipl": 50,
        "govt": 100,
        "scty": 80
      }
    },
    {
      "name": "Left-Wing Populism",
      "zh": "左翼民粹主义",
      "stats": {
        "econ": 60,
        "dipl": 40,
        "govt": 30,
        "scty": 70
      }
    },
    {
      "name": "Theocratic Distributism",
      "zh": "神权分配主义",
      "stats": {
        "econ": 60,
        "dipl": 40,
        "govt": 30,
        "scty": 20
      }
    },
    {
      "name": "Distributism",
      "zh": "分产主义",
      "stats": {
        "econ": 60,
        "dipl": 50,
        "govt": 50,
        "scty": 20
      }
    },
    {
      "name": "Social Liberalism",
      "zh": "社会自由主义",
      "stats": {
        "econ": 60,
        "dipl": 60,
        "govt": 60,
        "scty": 80
      }
    },
    {
      "name": "Christian Democracy",
      "zh": "基督教民主主义",
      "stats": {
        "econ": 60,
        "dipl": 60,
        "govt": 50,
        "scty": 30
      }
    },
    {
      "name": "Social Democracy",
      "zh": "社会民主主义",
      "stats": {
        "econ": 60,
        "dipl": 70,
        "govt": 60,
        "scty": 80
      }
    },
    {
      "name": "Progressivism",
      "zh": "进步主义",
      "stats": {
        "econ": 60,
        "dipl": 80,
        "govt": 60,
        "scty": 100
      }
    },
    {
      "name": "Anarcho-Mutualism",
      "zh": "无政府互助主义",
      "stats": {
        "econ": 60,
        "dipl": 50,
        "govt": 100,
        "scty": 70
      }
    },
    {
      "name": "National Totalitarianism",
      "zh": "民族极权主义",
      "stats": {
        "econ": 50,
        "dipl": 20,
        "govt": 0,
        "scty": 50
      }
    },
    {
      "name": "Global Totalitarianism",
      "zh": "全球极权主义",
      "stats": {
        "econ": 50,
        "dipl": 80,
        "govt": 0,
        "scty": 50
      }
    },
    {
      "name": "Technocracy",
      "zh": "技术官僚主义",
      "stats": {
        "econ": 60,
        "dipl": 60,
        "govt": 20,
        "scty": 70
      }
    },
    {
      "name": "Centrist",
      "zh": "中间主义",
      "stats": {
        "econ": 50,
        "dipl": 50,
        "govt": 50,
        "scty": 50
      }
    },
    {
      "name": "Liberalism",
      "zh": "自由主义",
      "stats": {
        "econ": 50,
        "dipl": 60,
        "govt": 60,
        "scty": 60
      }
    },
    {
      "name": "Religious Anarchism",
      "zh": "宗教无政府主义",
      "stats": {
        "econ": 50,
        "dipl": 50,
        "govt": 100,
        "scty": 20
      }
    },
    {
      "name": "Right-Wing Populism",
      "zh": "右翼民粹主义",
      "stats": {
        "econ": 40,
        "dipl": 30,
        "govt": 30,
        "scty": 30
      }
    },
    {
      "name": "Moderate Conservatism",
      "zh": "温和保守主义",
      "stats": {
        "econ": 40,
        "dipl": 40,
        "govt": 50,
        "scty": 30
      }
    },
    {
      "name": "Reactionary",
      "zh": "复古反动主义",
      "stats": {
        "econ": 40,
        "dipl": 40,
        "govt": 40,
        "scty": 10
      }
    },
    {
      "name": "Social Libertarianism",
      "zh": "社会自由意志主义",
      "stats": {
        "econ": 60,
        "dipl": 70,
        "govt": 80,
        "scty": 70
      }
    },
    {
      "name": "Libertarianism",
      "zh": "自由意志主义",
      "stats": {
        "econ": 40,
        "dipl": 60,
        "govt": 80,
        "scty": 60
      }
    },
    {
      "name": "Anarcho-Egoism",
      "zh": "无政府利己主义",
      "stats": {
        "econ": 40,
        "dipl": 50,
        "govt": 100,
        "scty": 50
      }
    },
    {
      "name": "Nazism",
      "zh": "纳粹主义",
      "stats": {
        "econ": 40,
        "dipl": 0,
        "govt": 0,
        "scty": 5
      }
    },
    {
      "name": "Autocracy",
      "zh": "专制主义",
      "stats": {
        "econ": 50,
        "dipl": 20,
        "govt": 20,
        "scty": 50
      }
    },
    {
      "name": "Fascism",
      "zh": "法西斯主义",
      "stats": {
        "econ": 40,
        "dipl": 20,
        "govt": 20,
        "scty": 20
      }
    },
    {
      "name": "Capitalist Fascism",
      "zh": "资本主义法西斯主义",
      "stats": {
        "econ": 20,
        "dipl": 20,
        "govt": 20,
        "scty": 20
      }
    },
    {
      "name": "Conservatism",
      "zh": "保守主义",
      "stats": {
        "econ": 30,
        "dipl": 40,
        "govt": 40,
        "scty": 20
      }
    },
    {
      "name": "Neo-Liberalism",
      "zh": "新自由主义",
      "stats": {
        "econ": 30,
        "dipl": 30,
        "govt": 50,
        "scty": 60
      }
    },
    {
      "name": "Classical Liberalism",
      "zh": "古典自由主义",
      "stats": {
        "econ": 30,
        "dipl": 60,
        "govt": 60,
        "scty": 80
      }
    },
    {
      "name": "Authoritarian Capitalism",
      "zh": "威权资本主义",
      "stats": {
        "econ": 20,
        "dipl": 30,
        "govt": 20,
        "scty": 40
      }
    },
    {
      "name": "State Capitalism",
      "zh": "国家资本主义",
      "stats": {
        "econ": 20,
        "dipl": 50,
        "govt": 30,
        "scty": 50
      }
    },
    {
      "name": "Neo-Conservatism",
      "zh": "新保守主义",
      "stats": {
        "econ": 20,
        "dipl": 20,
        "govt": 40,
        "scty": 20
      }
    },
    {
      "name": "Fundamentalism",
      "zh": "基要主义",
      "stats": {
        "econ": 20,
        "dipl": 30,
        "govt": 30,
        "scty": 5
      }
    },
    {
      "name": "Libertarian Capitalism",
      "zh": "自由意志资本主义",
      "stats": {
        "econ": 20,
        "dipl": 50,
        "govt": 80,
        "scty": 60
      }
    },
    {
      "name": "Market Anarchism",
      "zh": "市场无政府主义",
      "stats": {
        "econ": 20,
        "dipl": 50,
        "govt": 100,
        "scty": 50
      }
    },
    {
      "name": "Objectivism",
      "zh": "客观主义",
      "stats": {
        "econ": 10,
        "dipl": 50,
        "govt": 90,
        "scty": 40
      }
    },
    {
      "name": "Totalitarian Capitalism",
      "zh": "极权资本主义",
      "stats": {
        "econ": 0,
        "dipl": 30,
        "govt": 0,
        "scty": 50
      }
    },
    {
      "name": "Ultra-Capitalism",
      "zh": "极端资本主义",
      "stats": {
        "econ": 0,
        "dipl": 40,
        "govt": 50,
        "scty": 50
      }
    },
    {
      "name": "Anarcho-Capitalism",
      "zh": "无政府资本主义",
      "stats": {
        "econ": 0,
        "dipl": 50,
        "govt": 100,
        "scty": 50
      }
    }
  ]
};
