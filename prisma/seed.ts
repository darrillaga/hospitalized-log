import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create whitelist entries for initial users
  // Replace these with actual emails that should have access
  const whitelistEmails: string[] = [
    // Add your authorized emails here
    // Example: "family.member@gmail.com"
  ];

  for (const email of whitelistEmails) {
    await prisma.whitelistEntry.upsert({
      where: { email: email.toLowerCase() },
      update: {},
      create: {
        email: email.toLowerCase(),
        approved: true,
        approvedAt: new Date(),
      },
    });
    console.log(`Whitelisted: ${email}`);
  }

  console.log("Seeding completed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
