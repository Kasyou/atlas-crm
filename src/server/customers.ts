"use server";

import { revalidatePath } from "next/cache";

import { db } from "@/lib/db";
import {
  canAcceptCustomer,
  canConvertCustomer,
  canEditCustomer,
} from "@/lib/customer-access";
import {
  assignCustomerSchema,
  customerInputSchema,
  customerUpdateSchema,
  type CustomerInput,
} from "@/lib/validators";
import { actionError, type ActionResult } from "@/server/action-result";
import { requireUser } from "@/server/require-user";

function revalidateCustomers(customerId?: string) {
  revalidatePath("/customers");
  revalidatePath("/dashboard");
  if (customerId) revalidatePath(`/customers/${customerId}`);
}

async function ensureSalesOwner(ownerId: string) {
  const owner = await db.user.findUnique({ where: { id: ownerId } });
  if (!owner || owner.role !== "SALES" || !owner.active) {
    throw new Error("只能分配给有效的销售账号");
  }
  return owner;
}

export async function createCustomer(
  input: CustomerInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    const user = await requireUser();
    if (user.role === "FINANCE") throw new Error("财务不能新增客户");

    const data = customerInputSchema.parse(input);

    let ownerId: string | null = null;
    let assignedAt: Date | null = null;
    let acceptedAt: Date | null = null;

    if (user.role === "ADMIN") {
      ownerId = data.ownerId || null;
      if (ownerId) {
        await ensureSalesOwner(ownerId);
        assignedAt = new Date();
        acceptedAt = null;
      }
    } else {
      ownerId = user.id;
      assignedAt = new Date();
      acceptedAt = new Date();
    }

    const customer = await db.customer.create({
      data: {
        name: data.name,
        phone: data.phone,
        type: data.type,
        remark: data.remark,
        ownerId,
        assignedAt,
        acceptedAt,
        createdById: user.id,
      },
    });

    revalidateCustomers(customer.id);
    return { ok: true, data: { id: customer.id } };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function updateCustomer(
  customerId: string,
  input: Omit<CustomerInput, "ownerId">,
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const customer = await db.customer.findUnique({ where: { id: customerId } });
    if (!customer) throw new Error("客户不存在");
    if (!canEditCustomer(user.role, user.id, customer)) {
      throw new Error("没有权限编辑这个客户");
    }

    const data = customerUpdateSchema.parse(input);
    await db.customer.update({
      where: { id: customerId },
      data: {
        name: data.name,
        phone: data.phone,
        type: data.type,
        remark: data.remark,
      },
    });

    revalidateCustomers(customerId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function assignCustomer(input: {
  customerId: string;
  ownerId: string;
}): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (user.role !== "ADMIN") throw new Error("只有系统管理员可以分配客户");

    const data = assignCustomerSchema.parse(input);
    await ensureSalesOwner(data.ownerId);

    await db.customer.update({
      where: { id: data.customerId },
      data: {
        ownerId: data.ownerId,
        assignedAt: new Date(),
        acceptedAt: null,
      },
    });

    revalidateCustomers(data.customerId);
    revalidatePath("/follow-ups");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function acceptCustomer(customerId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const customer = await db.customer.findUnique({ where: { id: customerId } });
    if (!customer) throw new Error("客户不存在");
    if (!canAcceptCustomer(user.role, user.id, customer)) {
      throw new Error("当前客户不在待接收状态");
    }

    await db.customer.update({
      where: { id: customerId },
      data: { acceptedAt: new Date() },
    });

    revalidateCustomers(customerId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function rejectCustomer(customerId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const customer = await db.customer.findUnique({ where: { id: customerId } });
    if (!customer) throw new Error("客户不存在");
    if (!canAcceptCustomer(user.role, user.id, customer)) {
      throw new Error("当前客户不在待接收状态");
    }

    await db.customer.update({
      where: { id: customerId },
      data: { ownerId: null, assignedAt: null, acceptedAt: null },
    });

    revalidateCustomers(customerId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}

export async function convertCustomer(customerId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const customer = await db.customer.findUnique({ where: { id: customerId } });
    if (!customer) throw new Error("客户不存在");
    if (!canConvertCustomer(user.role, user.id, customer)) {
      throw new Error("只有负责人可以转化潜在客户");
    }

    await db.customer.update({
      where: { id: customerId },
      data: { status: "ACTIVE" },
    });

    revalidateCustomers(customerId);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: actionError(error) };
  }
}
