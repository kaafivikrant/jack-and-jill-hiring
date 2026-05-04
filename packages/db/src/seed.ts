import { prisma } from './client';
import { hash } from 'argon2';

async function main() {
  // Create skills taxonomy
  const skills = [
    { name: 'React', category: 'frontend', aliases: ['ReactJS', 'React.js'] },
    { name: 'Node.js', category: 'backend', aliases: ['Node', 'NodeJS'] },
    { name: 'TypeScript', category: 'language', aliases: ['TS'] },
    { name: 'Python', category: 'language', aliases: ['Py'] },
    { name: 'PostgreSQL', category: 'database', aliases: ['Postgres', 'PSQL'] },
    { name: 'AWS', category: 'cloud', aliases: ['Amazon Web Services'] },
    { name: 'Docker', category: 'devops', aliases: ['Containerization'] },
    { name: 'Kubernetes', category: 'devops', aliases: ['K8s'] },
    { name: 'GraphQL', category: 'api', aliases: ['GQL'] },
    { name: 'Machine Learning', category: 'ai', aliases: ['ML'] },
  ];

  for (const skill of skills) {
    await prisma.skill.upsert({
      where: { name: skill.name },
      update: {},
      create: skill,
    });
  }

  // Create admin user
  const adminPassword = await hash('admin123');
  const admin = await prisma.user.upsert({
    where: { email: 'admin@jackandjill.ai' },
    update: {},
    create: {
      email: 'admin@jackandjill.ai',
      emailHash: 'admin_hash',
      password: adminPassword,
      role: 'super_admin',
    },
  });

  // Create sample candidate
  const candidatePassword = await hash('candidate123');
  const candidateUser = await prisma.user.upsert({
    where: { email: 'jane@example.com' },
    update: {},
    create: {
      email: 'jane@example.com',
      emailHash: 'jane_hash',
      password: candidatePassword,
      role: 'candidate',
    },
  });

  const candidate = await prisma.candidate.upsert({
    where: { userId: candidateUser.id },
    update: {},
    create: {
      userId: candidateUser.id,
      headline: 'Senior Full Stack Engineer',
      summary: 'Passionate about building scalable systems with 6+ years of experience.',
      remotePreference: 'hybrid',
      profileCompleteness: 85,
      salaryMin: 180000,
      salaryMax: 220000,
      salaryCurrency: 'USD',
      salaryPeriod: 'yearly',
      equityPreference: 'preferred',
    },
  });

  // Create candidate skills
  const reactSkill = await prisma.skill.findUnique({ where: { name: 'React' } });
  const nodeSkill = await prisma.skill.findUnique({ where: { name: 'Node.js' } });

  if (reactSkill) {
    await prisma.candidateSkill.upsert({
      where: { candidateId_skillId: { candidateId: candidate.id, skillId: reactSkill.id } },
      update: {},
      create: {
        candidateId: candidate.id,
        skillId: reactSkill.id,
        proficiency: 5,
        yearsExperience: 6,
      },
    });
  }

  if (nodeSkill) {
    await prisma.candidateSkill.upsert({
      where: { candidateId_skillId: { candidateId: candidate.id, skillId: nodeSkill.id } },
      update: {},
      create: {
        candidateId: candidate.id,
        skillId: nodeSkill.id,
        proficiency: 4,
        yearsExperience: 5,
      },
    });
  }

  // Create sample employer
  const employerPassword = await hash('employer123');
  const employerUser = await prisma.user.upsert({
    where: { email: 'hr@acme.com' },
    update: {},
    create: {
      email: 'hr@acme.com',
      emailHash: 'hr_hash',
      password: employerPassword,
      role: 'employer',
    },
  });

  const employer = await prisma.employer.upsert({
    where: { userId: employerUser.id },
    update: {},
    create: {
      userId: employerUser.id,
      companyName: 'Acme Corp',
      domain: 'acme.com',
      domainVerified: true,
      size: '51-200',
      industry: 'Technology',
    },
  });

  // Create sample job
  const job = await prisma.job.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      employerId: employer.id,
      title: 'Senior Full Stack Engineer',
      description: 'We are looking for an experienced Full Stack Engineer to join our team. You will be working with React, Node.js, and PostgreSQL to build scalable web applications.',
      department: 'Engineering',
      level: 'senior',
      salaryMin: 190000,
      salaryMax: 240000,
      salaryCurrency: 'USD',
      salaryPeriod: 'yearly',
      equityAvailable: true,
      locationType: 'hybrid',
      status: 'published',
      publishedAt: new Date(),
    },
  });

  // Create job requirements
  if (reactSkill) {
    await prisma.jobRequirement.upsert({
      where: { id: '00000000-0000-0000-0000-000000000001' },
      update: {},
      create: {
        id: '00000000-0000-0000-0000-000000000001',
        jobId: job.id,
        skillId: reactSkill.id,
        skillName: 'React',
        required: true,
        minProficiency: 4,
        minYears: 4,
      },
    });
  }

  if (nodeSkill) {
    await prisma.jobRequirement.upsert({
      where: { id: '00000000-0000-0000-0000-000000000002' },
      update: {},
      create: {
        id: '00000000-0000-0000-0000-000000000002',
        jobId: job.id,
        skillId: nodeSkill.id,
        skillName: 'Node.js',
        required: true,
        minProficiency: 3,
        minYears: 3,
      },
    });
  }

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
