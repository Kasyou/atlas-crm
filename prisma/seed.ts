import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

const d = (value: string) => new Date(`${value}T12:00:00.000Z`);

function item(product: { id: string; defaultPriceCents: number }, quantity: number) {
  return {
    productId: product.id,
    unitPriceCents: product.defaultPriceCents,
    quantity,
    subtotalCents: product.defaultPriceCents * quantity,
  };
}

function total(lines: Array<{ subtotalCents: number }>) {
  return lines.reduce((sum, line) => sum + line.subtotalCents, 0);
}

async function main() {
  await prisma.approvalEvent.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.invoice.deleteMany();
  await prisma.receivable.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.quoteItem.deleteMany();
  await prisma.quote.deleteMany();
  await prisma.followUp.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();
  await prisma.documentSequence.deleteMany();

  const passwordAdmin = await hash("Admin123!", 10);
  const passwordSales = await hash("Sales123!", 10);
  const passwordFinance = await hash("Finance123!", 10);

  const admin = await prisma.user.create({
    data: {
      name: "林知远",
      email: "admin@atlas.local",
      passwordHash: passwordAdmin,
      role: "ADMIN",
      phone: "13800000001",
    },
  });
  const sales = await prisma.user.create({
    data: {
      name: "陈思雨",
      email: "sales@atlas.local",
      passwordHash: passwordSales,
      role: "SALES",
      phone: "13800000002",
    },
  });
  const finance = await prisma.user.create({
    data: {
      name: "周明",
      email: "finance@atlas.local",
      passwordHash: passwordFinance,
      role: "FINANCE",
      phone: "13800000003",
    },
  });

  const products = await Promise.all(
    [
      ["P-1001", "标准版 License", "Standard", "套", 1200000],
      ["P-1002", "专业版 License", "Professional", "套", 2800000],
      ["P-1003", "实施服务", "Implementation", "次", 800000],
      ["P-1004", "培训服务", "Training", "场", 300000],
      ["P-1005", "数据迁移", "Migration", "次", 500000],
      ["P-1006", "年度运维", "Support", "年", 600000],
      ["P-1007", "定制开发", "Custom", "人天", 1500000],
      ["P-1008", "增值模块", "Add-on", "个", 450000],
    ].map(([sku, name, model, unit, price]) =>
      prisma.product.create({
        data: {
          sku: sku as string,
          name: name as string,
          model: model as string,
          unit: unit as string,
          defaultPriceCents: price as number,
          createdById: admin.id,
        },
      }),
    ),
  );
  const [standard, professional, implementation, training, migration, support, custom] =
    products;

  const customers = await Promise.all(
    [
      ["星海科技", "13811110001", "A", "ACTIVE", sales.id, "重点客户，Q4 续约"],
      ["云岭制造", "13811110002", "A", "ACTIVE", sales.id, "集团型客户，多部门采购"],
      ["北辰医疗", "13811110003", "B", "ACTIVE", sales.id, "合规要求高，需专票"],
      ["嘉禾零售", "13811110004", "B", "LEAD", sales.id, "展会线索，待确认预算"],
      ["远山教育", "13811110005", "B", "ACTIVE", sales.id, "从竞品替换"],
      ["蓝湾物流", "13811110006", "A", "ACTIVE", sales.id, "全国网点，实施分阶段"],
      ["清源能源", "13811110007", "B", "LEAD", null, "官网留资，待分配"],
      ["森屿设计", "13811110008", "C", "LEAD", null, "小团队，标准版意向"],
      ["和光传媒", "13811110009", "B", "ACTIVE", admin.id, "老客户转介绍"],
      ["启明咨询", "13811110010", "C", "ACTIVE", sales.id, "轻量使用"],
      ["拓维电子", "13811110011", "A", "ACTIVE", sales.id, "年度框架协议"],
      ["海纳食品", "13811110012", "B", "LEAD", null, "待分配，华东区域"],
    ].map(([name, phone, type, status, ownerId, remark]) =>
      prisma.customer.create({
        data: {
          name: name as string,
          phone: phone as string,
          type: type as string,
          status: status as string,
          ownerId: ownerId as string | null,
          assignedAt: ownerId ? d("2026-10-20") : null,
          acceptedAt: ownerId ? d("2026-10-20") : null,
          createdById: admin.id,
          remark: remark as string,
          createdAt: d("2026-10-20"),
        },
      }),
    ),
  );
  const [
    xinghai,
    yunling,
    beichen,
    jiahe,
    yuanshan,
    lanwan,
    qingyuan,
    senyu,
    heguang,
    qiming,
    tuowei,
    haina,
  ] = customers;

  await prisma.customer.update({
    where: { id: qiming.id },
    data: { createdAt: d("2026-12-01") },
  });
  await prisma.customer.update({
    where: { id: haina.id },
    data: { createdAt: d("2026-12-01") },
  });

  const followUpSeeds = [
    [xinghai, sales.id, "电话", "确认续约预算，客户希望增加两个增值模块。", "2026-11-24"],
    [xinghai, sales.id, "拜访", "与信息部确认上线时间，预计 12 月中旬。", "2026-11-18"],
    [yunling, sales.id, "微信", "发送专业版报价单，等待采购流程。", "2026-11-26"],
    [beichen, sales.id, "电话", "财务确认专票信息，税号已收集。", "2026-11-25"],
    [jiahe, sales.id, "拜访", "了解门店数量，预算约 8 万。", "2026-11-21"],
    [yuanshan, sales.id, "邮箱", "发送迁移方案和培训计划。", "2026-11-20"],
    [lanwan, sales.id, "电话", "确认分阶段实施范围。", "2026-11-27"],
    [heguang, admin.id, "微信", "老客户回访，暂无新增需求。", "2026-11-15"],
    [qiming, sales.id, "电话", "确认基础版使用情况。", "2026-11-12"],
    [tuowei, sales.id, "拜访", "年度框架协议续签沟通。", "2026-11-28"],
    [haina, sales.id, "微信", "首次触达，等待回复。", "2026-11-29"],
  ] as const;

  for (const [customer, userId, method, content, date] of followUpSeeds) {
    await prisma.followUp.create({
      data: {
        customerId: customer.id,
        userId,
        method,
        content,
        followUpDate: d(date),
        createdAt: d(date),
      },
    });
  }

  const q1Lines = [item(standard, 1), item(implementation, 1)];
  await prisma.quote.create({
    data: {
      quoteNo: "Q-202611-0001",
      name: "星海科技标准版续约",
      customerId: xinghai.id,
      ownerId: sales.id,
      status: "DRAFT",
      totalCents: total(q1Lines),
      remark: "续约 + 实施，待补充折扣。",
      createdAt: d("2026-11-05"),
      items: { create: q1Lines },
    },
  });

  const q2Lines = [item(professional, 2), item(training, 2)];
  const q2 = await prisma.quote.create({
    data: {
      quoteNo: "Q-202611-0002",
      name: "云岭制造专业版采购",
      customerId: yunling.id,
      ownerId: sales.id,
      status: "PENDING",
      totalCents: total(q2Lines),
      remark: "含两场现场培训。",
      submittedAt: d("2026-11-18"),
      createdAt: d("2026-11-16"),
      items: { create: q2Lines },
    },
  });

  const q3Lines = [item(professional, 1), item(migration, 1)];
  const q3 = await prisma.quote.create({
    data: {
      quoteNo: "Q-202611-0003",
      name: "北辰医疗专业版 + 数据迁移",
      customerId: beichen.id,
      ownerId: sales.id,
      status: "APPROVED",
      totalCents: total(q3Lines),
      remark: "客户要求专票。",
      submittedAt: d("2026-11-20"),
      decidedAt: d("2026-11-21"),
      decidedById: finance.id,
      createdAt: d("2026-11-19"),
      items: { create: q3Lines },
    },
  });

  const q4Lines = [item(standard, 1)];
  const q4 = await prisma.quote.create({
    data: {
      quoteNo: "Q-202611-0004",
      name: "嘉禾零售标准版试用",
      customerId: jiahe.id,
      ownerId: sales.id,
      status: "REJECTED",
      totalCents: total(q4Lines),
      remark: "客户希望 8 折。",
      submittedAt: d("2026-11-22"),
      decidedAt: d("2026-11-23"),
      decidedById: finance.id,
      rejectReason: "折扣超出销售权限，请调整后重新提交。",
      createdAt: d("2026-11-21"),
      items: { create: q4Lines },
    },
  });

  const q5Lines = [item(standard, 3), item(training, 1)];
  const q5 = await prisma.quote.create({
    data: {
      quoteNo: "Q-202611-0005",
      name: "远山教育三套标准版",
      customerId: yuanshan.id,
      ownerId: sales.id,
      status: "CONVERTED",
      totalCents: total(q5Lines),
      remark: "已转订单。",
      submittedAt: d("2026-11-10"),
      decidedAt: d("2026-11-11"),
      decidedById: finance.id,
      createdAt: d("2026-11-09"),
      items: { create: q5Lines },
    },
    include: { items: true },
  });

  const q7Lines = [item(standard, 2), item(support, 1)];
  const q7 = await prisma.quote.create({
    data: {
      quoteNo: "Q-202611-0006",
      name: "拓维电子年度框架",
      customerId: tuowei.id,
      ownerId: sales.id,
      status: "CONVERTED",
      totalCents: total(q7Lines),
      remark: "年度框架协议首单。",
      submittedAt: d("2026-11-24"),
      decidedAt: d("2026-11-25"),
      decidedById: finance.id,
      createdAt: d("2026-11-23"),
      items: { create: q7Lines },
    },
    include: { items: true },
  });

  const q6Lines = [item(professional, 1), item(custom, 4)];
  const q6 = await prisma.quote.create({
    data: {
      quoteNo: "Q-202612-0001",
      name: "蓝湾物流定制开发",
      customerId: lanwan.id,
      ownerId: sales.id,
      status: "PENDING",
      totalCents: total(q6Lines),
      remark: "定制接口开发，待财务审核。",
      submittedAt: d("2026-12-01"),
      createdAt: d("2026-11-30"),
      items: { create: q6Lines },
    },
  });

  const order1 = await prisma.order.create({
    data: {
      orderNo: "O-202611-0001",
      name: "远山教育三套标准版",
      quoteId: q5.id,
      customerId: yuanshan.id,
      ownerId: sales.id,
      status: "APPROVED",
      totalCents: q5.totalCents,
      remark: "由报价 Q-202611-0005 转入。",
      submittedAt: d("2026-11-12"),
      decidedAt: d("2026-11-13"),
      decidedById: finance.id,
      createdAt: d("2026-11-12"),
      items: {
        create: q5.items.map((line) => ({
          productId: line.productId,
          unitPriceCents: line.unitPriceCents,
          quantity: line.quantity,
          subtotalCents: line.subtotalCents,
          remark: line.remark,
        })),
      },
    },
  });

  const o2Lines = [item(professional, 1), item(implementation, 1)];
  const order2 = await prisma.order.create({
    data: {
      orderNo: "O-202611-0002",
      name: "云岭制造专业版追加",
      customerId: yunling.id,
      ownerId: sales.id,
      status: "PENDING",
      totalCents: total(o2Lines),
      remark: "独立订单，等待审核。",
      submittedAt: d("2026-11-19"),
      createdAt: d("2026-11-19"),
      items: { create: o2Lines },
    },
  });

  const o3Lines = [item(standard, 1)];
  const order3 = await prisma.order.create({
    data: {
      orderNo: "O-202611-0003",
      name: "嘉禾零售标准版",
      customerId: jiahe.id,
      ownerId: sales.id,
      status: "REJECTED",
      totalCents: total(o3Lines),
      remark: "客户预算未确认。",
      submittedAt: d("2026-11-23"),
      decidedAt: d("2026-11-24"),
      decidedById: finance.id,
      rejectReason: "客户回款条件不明确，暂缓。",
      createdAt: d("2026-11-23"),
      items: { create: o3Lines },
    },
  });

  const order4 = await prisma.order.create({
    data: {
      orderNo: "O-202611-0004",
      name: "拓维电子年度框架首单",
      quoteId: q7.id,
      customerId: tuowei.id,
      ownerId: sales.id,
      status: "APPROVED",
      totalCents: q7.totalCents,
      remark: "由报价 Q-202611-0006 转入。",
      submittedAt: d("2026-11-26"),
      decidedAt: d("2026-11-27"),
      decidedById: finance.id,
      createdAt: d("2026-11-26"),
      items: {
        create: q7.items.map((line) => ({
          productId: line.productId,
          unitPriceCents: line.unitPriceCents,
          quantity: line.quantity,
          subtotalCents: line.subtotalCents,
          remark: line.remark,
        })),
      },
    },
  });

  const o5Lines = [item(standard, 1)];
  const order5 = await prisma.order.create({
    data: {
      orderNo: "O-202611-0005",
      name: "星海科技标准版续约首单",
      customerId: xinghai.id,
      ownerId: sales.id,
      status: "APPROVED",
      totalCents: total(o5Lines),
      remark: "续约首单，待收款。",
      submittedAt: d("2026-11-28"),
      decidedAt: d("2026-11-29"),
      decidedById: finance.id,
      createdAt: d("2026-11-28"),
      items: { create: o5Lines },
    },
  });

  const historySpecs = [
    {
      orderNo: "O-202608-0001",
      name: "北辰医疗专业版首单",
      customerId: beichen.id,
      createdAt: "2026-08-15",
      decidedAt: "2026-08-16",
      paidAt: "2026-08-20",
      lines: [item(professional, 1), item(migration, 1)],
    },
    {
      orderNo: "O-202609-0001",
      name: "蓝湾物流标准版 + 运维",
      customerId: lanwan.id,
      createdAt: "2026-09-18",
      decidedAt: "2026-09-19",
      paidAt: "2026-09-25",
      lines: [item(standard, 1), item(support, 1)],
    },
    {
      orderNo: "O-202610-0001",
      name: "拓维电子专业版增购",
      customerId: tuowei.id,
      createdAt: "2026-10-22",
      decidedAt: "2026-10-23",
      paidAt: "2026-10-30",
      lines: [item(standard, 3), item(support, 1)],
    },
  ];

  const historyOrders: Array<{
    id: string;
    createdAt: string;
    decidedAt: string;
  }> = [];
  const historyPayments: Array<{
    receivableId: string;
    amountCents: number;
    method: string;
    paidAt: Date;
    operatorId: string;
    remark: string;
    createdAt: Date;
  }> = [];

  for (const spec of historySpecs) {
    const order = await prisma.order.create({
      data: {
        orderNo: spec.orderNo,
        name: spec.name,
        customerId: spec.customerId,
        ownerId: sales.id,
        status: "APPROVED",
        totalCents: total(spec.lines),
        remark: "历史成交订单。",
        submittedAt: d(spec.createdAt),
        decidedAt: d(spec.decidedAt),
        decidedById: finance.id,
        createdAt: d(spec.createdAt),
        items: { create: spec.lines },
      },
    });

    const receivable = await prisma.receivable.create({
      data: {
        orderId: order.id,
        customerId: spec.customerId,
        status: "PAID",
        totalCents: order.totalCents,
        receivedCents: order.totalCents,
        createdAt: d(spec.decidedAt),
      },
    });

    historyOrders.push({
      id: order.id,
      createdAt: spec.createdAt,
      decidedAt: spec.decidedAt,
    });
    historyPayments.push({
      receivableId: receivable.id,
      amountCents: receivable.totalCents,
      method: "PUBLIC",
      paidAt: d(spec.paidAt),
      operatorId: finance.id,
      remark: "历史回款",
      createdAt: d(spec.paidAt),
    });
  }

  const receivable1 = await prisma.receivable.create({
    data: {
      orderId: order1.id,
      customerId: yuanshan.id,
      status: "PAID",
      totalCents: order1.totalCents,
      receivedCents: order1.totalCents,
      createdAt: d("2026-11-13"),
    },
  });
  const receivable4 = await prisma.receivable.create({
    data: {
      orderId: order4.id,
      customerId: tuowei.id,
      status: "PARTIAL",
      totalCents: order4.totalCents,
      receivedCents: 2000000,
      createdAt: d("2026-11-27"),
    },
  });
  await prisma.receivable.create({
    data: {
      orderId: order5.id,
      customerId: xinghai.id,
      status: "PENDING",
      totalCents: order5.totalCents,
      receivedCents: 0,
      createdAt: d("2026-11-29"),
    },
  });

  await prisma.payment.createMany({
    data: [
      {
        receivableId: receivable1.id,
        amountCents: 2000000,
        method: "PUBLIC",
        paidAt: d("2026-11-15"),
        operatorId: finance.id,
        remark: "首笔回款",
        createdAt: d("2026-11-15"),
      },
      {
        receivableId: receivable1.id,
        amountCents: receivable1.totalCents - 2000000,
        method: "PUBLIC",
        paidAt: d("2026-11-20"),
        operatorId: finance.id,
        remark: "尾款",
        createdAt: d("2026-11-20"),
      },
      {
        receivableId: receivable4.id,
        amountCents: 1200000,
        method: "PRIVATE",
        paidAt: d("2026-11-28"),
        operatorId: finance.id,
        remark: "首付款",
        createdAt: d("2026-11-28"),
      },
      {
        receivableId: receivable4.id,
        amountCents: 800000,
        method: "PUBLIC",
        paidAt: d("2026-12-01"),
        operatorId: finance.id,
        remark: "十二月回款",
        createdAt: d("2026-12-01"),
      },
      ...historyPayments,
    ],
  });

  await prisma.invoice.createMany({
    data: [
      {
        invoiceNo: "INV-202611-0001",
        orderId: order1.id,
        customerId: yuanshan.id,
        type: "SPECIAL",
        amountCents: order1.totalCents,
        title: "远山教育科技有限公司",
        taxNo: "91310101MA1K000001",
        bank: "招商银行上海分行",
        bankAccount: "6225880000000001",
        address: "上海市徐汇区",
        issuedAt: d("2026-11-16"),
        remark: "首单专票",
        createdById: finance.id,
      },
      {
        invoiceNo: "INV-202611-0002",
        orderId: order4.id,
        customerId: tuowei.id,
        type: "GENERAL",
        amountCents: 1200000,
        title: "拓维电子有限公司",
        taxNo: "91310101MA1K000002",
        bank: "中国银行深圳分行",
        bankAccount: "6225880000000002",
        address: "深圳市南山区",
        issuedAt: d("2026-11-29"),
        remark: "按回款金额开票",
        createdById: finance.id,
      },
    ],
  });

  const expenses = await Promise.all([
    prisma.expense.create({
      data: {
        expenseNo: "E-202611-0001",
        type: "TRAVEL",
        amountCents: 128000,
        expenseDate: d("2026-11-25"),
        description: "上海客户拜访差旅",
        status: "PENDING",
        applicantId: sales.id,
        createdAt: d("2026-11-25"),
      },
    }),
    prisma.expense.create({
      data: {
        expenseNo: "E-202611-0002",
        type: "ENTERTAINMENT",
        amountCents: 86000,
        expenseDate: d("2026-11-20"),
        description: "客户答谢晚宴",
        status: "APPROVED",
        applicantId: sales.id,
        approverId: finance.id,
        approvedAt: d("2026-11-21"),
        createdAt: d("2026-11-20"),
      },
    }),
    prisma.expense.create({
      data: {
        expenseNo: "E-202611-0003",
        type: "OFFICE",
        amountCents: 32000,
        expenseDate: d("2026-11-10"),
        description: "打印耗材",
        status: "PAID",
        applicantId: sales.id,
        approverId: finance.id,
        approvedAt: d("2026-11-11"),
        paidAt: d("2026-11-12"),
        createdAt: d("2026-11-10"),
      },
    }),
    prisma.expense.create({
      data: {
        expenseNo: "E-202611-0004",
        type: "TRAVEL",
        amountCents: 240000,
        expenseDate: d("2026-11-18"),
        description: "北京行业峰会",
        status: "REJECTED",
        applicantId: admin.id,
        approverId: finance.id,
        rejectReason: "缺少会议邀请函，请补充附件。",
        createdAt: d("2026-11-18"),
      },
    }),
    prisma.expense.create({
      data: {
        expenseNo: "E-202611-0005",
        type: "OFFICE",
        amountCents: 56000,
        expenseDate: d("2026-11-28"),
        description: "团队办公用品",
        status: "APPROVED",
        applicantId: sales.id,
        approverId: finance.id,
        approvedAt: d("2026-11-29"),
        createdAt: d("2026-11-28"),
      },
    }),
    prisma.expense.create({
      data: {
        expenseNo: "E-202612-0001",
        type: "OFFICE",
        amountCents: 15000,
        expenseDate: d("2026-12-01"),
        description: "财务凭证打印",
        status: "PENDING",
        applicantId: finance.id,
        createdAt: d("2026-12-01"),
      },
    }),
  ]);

  const events = [
    ["QUOTE", q2.id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-18"],
    ["QUOTE", q3.id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-20"],
    ["QUOTE", q3.id, "APPROVE", "PENDING", "APPROVED", "价格与交付范围确认。", finance.id, "2026-11-21"],
    ["QUOTE", q4.id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-22"],
    ["QUOTE", q4.id, "REJECT", "PENDING", "REJECTED", "折扣超出销售权限。", finance.id, "2026-11-23"],
    ["QUOTE", q5.id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-10"],
    ["QUOTE", q5.id, "APPROVE", "PENDING", "APPROVED", "同意。", finance.id, "2026-11-11"],
    ["QUOTE", q5.id, "CONVERT", "APPROVED", "CONVERTED", "转订单 O-202611-0001。", sales.id, "2026-11-12"],
    ["QUOTE", q6.id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-12-01"],
    ["ORDER", order1.id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-12"],
    ["ORDER", order1.id, "APPROVE", "PENDING", "APPROVED", "同意，生成应收。", finance.id, "2026-11-13"],
    ["ORDER", order2.id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-19"],
    ["ORDER", order3.id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-23"],
    ["ORDER", order3.id, "REJECT", "PENDING", "REJECTED", "回款条件不明确。", finance.id, "2026-11-24"],
    ["ORDER", order4.id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-26"],
    ["ORDER", order4.id, "APPROVE", "PENDING", "APPROVED", "同意。", finance.id, "2026-11-27"],
    ["ORDER", order5.id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-28"],
    ["ORDER", order5.id, "APPROVE", "PENDING", "APPROVED", "同意。", finance.id, "2026-11-29"],
  ] as const;

  for (const [entityType, entityId, action, fromStatus, toStatus, comment, actorId, date] of events) {
    await prisma.approvalEvent.create({
      data: {
        entityType,
        entityId,
        action,
        fromStatus,
        toStatus,
        comment,
        actorId,
        createdAt: d(date),
      },
    });
  }

  for (const order of historyOrders) {
    await prisma.approvalEvent.createMany({
      data: [
        {
          entityType: "ORDER",
          entityId: order.id,
          action: "SUBMIT",
          fromStatus: "DRAFT",
          toStatus: "PENDING",
          actorId: sales.id,
          createdAt: d(order.createdAt),
        },
        {
          entityType: "ORDER",
          entityId: order.id,
          action: "APPROVE",
          fromStatus: "PENDING",
          toStatus: "APPROVED",
          comment: "历史订单，自动归档。",
          actorId: finance.id,
          createdAt: d(order.decidedAt),
        },
      ],
    });
  }

  const expenseEvents = [
    [expenses[0].id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-25"],
    [expenses[1].id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-20"],
    [expenses[1].id, "APPROVE", "PENDING", "APPROVED", "同意。", finance.id, "2026-11-21"],
    [expenses[2].id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-10"],
    [expenses[2].id, "APPROVE", "PENDING", "APPROVED", "同意。", finance.id, "2026-11-11"],
    [expenses[2].id, "PAY", "APPROVED", "PAID", "已付款。", finance.id, "2026-11-12"],
    [expenses[3].id, "SUBMIT", "DRAFT", "PENDING", null, admin.id, "2026-11-18"],
    [expenses[3].id, "REJECT", "PENDING", "REJECTED", "缺少会议邀请函。", finance.id, "2026-11-19"],
    [expenses[4].id, "SUBMIT", "DRAFT", "PENDING", null, sales.id, "2026-11-28"],
    [expenses[4].id, "APPROVE", "PENDING", "APPROVED", "同意。", finance.id, "2026-11-29"],
    [expenses[5].id, "SUBMIT", "DRAFT", "PENDING", null, finance.id, "2026-12-01"],
  ] as const;

  for (const [entityId, action, fromStatus, toStatus, comment, actorId, date] of expenseEvents) {
    await prisma.approvalEvent.create({
      data: {
        entityType: "EXPENSE",
        entityId,
        action,
        fromStatus,
        toStatus,
        comment,
        actorId,
        createdAt: d(date),
      },
    });
  }

  await prisma.documentSequence.createMany({
    data: [
      { type: "QUOTE", dateKey: "2026-11", seq: 6 },
      { type: "QUOTE", dateKey: "2026-12", seq: 1 },
      { type: "ORDER", dateKey: "2026-08", seq: 1 },
      { type: "ORDER", dateKey: "2026-09", seq: 1 },
      { type: "ORDER", dateKey: "2026-10", seq: 1 },
      { type: "ORDER", dateKey: "2026-11", seq: 5 },
      { type: "EXPENSE", dateKey: "2026-11", seq: 5 },
      { type: "EXPENSE", dateKey: "2026-12", seq: 1 },
      { type: "INVOICE", dateKey: "2026-11", seq: 2 },
    ],
  });

  console.log("Seed complete:");
  console.log(`  users: 3`);
  console.log(`  products: ${products.length}`);
  console.log(`  customers: ${customers.length}`);
  console.log(`  quotes: 7`);
  console.log(`  orders: 8`);
  console.log(`  receivables: 6`);
  console.log(`  expenses: ${expenses.length}`);
  console.log(`  pending quotes: ${[q2, q6].length}`);
  console.log(`  unassigned customers: ${[qingyuan, senyu, haina].length}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
