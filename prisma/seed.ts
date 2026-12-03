import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Clear existing data (optional - comment out if you want to keep existing)
  await prisma.note.deleteMany()
  await prisma.returnRequest.deleteMany()
  
  console.log('Creating return requests...')

  // Create return requests with different statuses
  const returns = [
    {
      customerName: 'John Doe',
      customerEmail: 'john.doe@example.com',
      phoneNumber: '+1-555-0101',
      orderNumber: 'ORD-2024-001',
      purchaseDate: '2024-11-15',
      itemName: 'Wireless Headphones',
      itemSku: 'WH-001',
      quantity: 1,
      purchasePrice: 7999,
      returnReason: 'DAMAGED' as const,
      description: 'Left speaker is not working properly',
      status: 'OPEN' as const,
    },
    {
      customerName: 'Jane Smith',
      customerEmail: 'jane.smith@example.com',
      phoneNumber: '+1-555-0102',
      orderNumber: 'ORD-2024-002',
      purchaseDate: '2024-11-20',
      itemName: 'Laptop Stand',
      itemSku: 'LS-200',
      quantity: 1,
      purchasePrice: 4999,
      returnReason: 'WRONG_ITEM' as const,
      description: 'Received black color instead of silver',
      status: 'IN_REVIEW' as const,
    },
    {
      customerName: 'Bob Johnson',
      customerEmail: 'bob.j@example.com',
      phoneNumber: '+1-555-0103',
      orderNumber: 'ORD-2024-003',
      purchaseDate: '2024-10-30',
      itemName: 'Running Shoes',
      itemSku: 'RS-42',
      quantity: 1,
      purchasePrice: 12999,
      returnReason: 'SIZE_ISSUE' as const,
      description: 'Size 42 is too small, need size 44',
      status: 'APPROVED' as const,
      resolutionType: 'REFUND' as const,
      refundAmount: 12999,
      adminNotes: 'Approved for full refund. Customer can keep the shoes.',
    },
    {
      customerName: 'Alice Williams',
      customerEmail: 'alice.w@example.com',
      phoneNumber: '+1-555-0104',
      orderNumber: 'ORD-2024-004',
      purchaseDate: '2024-11-01',
      itemName: 'Smart Watch',
      itemSku: 'SW-300',
      quantity: 1,
      purchasePrice: 29999,
      returnReason: 'NOT_AS_DESCRIBED' as const,
      description: 'Product description mentioned water resistance which is not present',
      status: 'REJECTED' as const,
      adminNotes: 'Product description clearly states splash resistant, not water resistant',
    },
    {
      customerName: 'Charlie Brown',
      customerEmail: 'charlie.b@example.com',
      phoneNumber: '+1-555-0105',
      orderNumber: 'ORD-2024-005',
      purchaseDate: '2024-10-15',
      itemName: 'Bluetooth Speaker',
      itemSku: 'BS-100',
      quantity: 2,
      purchasePrice: 9998,
      returnReason: 'DAMAGED' as const,
      description: 'Both speakers arrived with dents on the casing',
      status: 'COMPLETED' as const,
      resolutionType: 'REPLACEMENT' as const,
      adminNotes: 'Replacement shipped via expedited shipping',
    },
  ]

  for (const returnData of returns) {
    const created = await prisma.returnRequest.create({
      data: {
        ...returnData,
        reference: `RET-2026-${String(returns.indexOf(returnData) + 1).padStart(6, '0')}`,
      },
    })
    console.log(`✅ Created: ${created.reference} (${created.status})`)

    // Add notes to some returns
    if (returnData.status !== 'OPEN') {
      await prisma.note.create({
        data: {
          returnRequestId: created.id,
          content: `Return status changed to ${returnData.status}`,
        },
      })
    }
  }

  console.log('✅ Seeding completed!')
  console.log(`📊 Created ${returns.length} return requests`)
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
