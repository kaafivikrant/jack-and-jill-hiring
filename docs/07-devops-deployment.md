# Jack & Jill - DevOps & Deployment Guide

## 1. Infrastructure Stack

| Component | Technology |
|-----------|------------|
| Cloud | AWS (us-east-1 primary, us-west-2 standby) |
| Container Orchestration | Amazon ECS (Fargate) |
| Frontend Hosting | Vercel |
| Primary Database | PostgreSQL 16 (RDS Aurora Serverless v2) |
| Cache | Redis 7 (ElastiCache) |
| Search | OpenSearch (managed Elasticsearch) |
| Vector DB | Pinecone or pgvector |
| Message Queue | Amazon MSK (Kafka) or SNS + SQS |
| Object Storage | S3 + CloudFront |
| AI/ML APIs | OpenAI / Anthropic |
| Auth | Clerk |
| IaC | Terraform |
| CI/CD | GitHub Actions |
| Monitoring | Datadog or Grafana Cloud |

## 2. Local Development Setup

```bash
# Clone and setup
git clone https://github.com/your-org/jack-and-jill.git
cd jack-and-jill

# Install dependencies
pnpm install

# Setup environment
cp .env.example .env
# Edit .env with your API keys

# Start services
docker-compose up -d postgres redis opensearch kafka

# Run migrations
pnpm db:migrate

# Seed data
pnpm db:seed

# Start dev server
pnpm dev
```

### docker-compose.yml
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: jackjill
      POSTGRES_PASSWORD: devpassword
      POSTGRES_DB: jackandjill
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  opensearch:
    image: opensearchproject/opensearch:2.11.0
    environment:
      - discovery.type=single-node
      - "OPENSEARCH_JAVA_OPTS=-Xms512m -Xmx512m"
    ports:
      - "9200:9200"

  kafka:
    image: confluentinc/cp-kafka:7.5.0
    ports:
      - "9092:9092"
    environment:
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://localhost:9092

  zookeeper:
    image: confluentinc/cp-zookeeper:7.5.0
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181

volumes:
  postgres_data:
```

## 3. CI/CD Pipeline (GitHub Actions)

```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: pnpm/action-setup@v2
        with:
          version: 8

      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'

      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm typecheck
      - run: pnpm test
      - run: pnpm test:e2e

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1

      - name: Login to Amazon ECR
        id: login-ecr
        uses: aws-actions/amazon-ecr-login@v2

      - name: Build and push images
        env:
          ECR_REGISTRY: ${{ steps.login-ecr.outputs.registry }}
        run: |
          docker build -t $ECR_REGISTRY/jackjill-api:${{ github.sha }} -f docker/Dockerfile.api .
          docker build -t $ECR_REGISTRY/jackjill-worker:${{ github.sha }} -f docker/Dockerfile.worker .
          docker push $ECR_REGISTRY/jackjill-api:${{ github.sha }}
          docker push $ECR_REGISTRY/jackjill-worker:${{ github.sha }}

  deploy-staging:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1

      - name: Deploy to ECS Staging
        run: |
          aws ecs update-service \
            --cluster jackjill-staging \
            --service api \
            --force-new-deployment

      - name: Deploy frontend to Vercel
        run: |
          vercel deploy --prebuilt --token=${{ secrets.VERCEL_TOKEN }}

  deploy-production:
    needs: deploy-staging
    runs-on: ubuntu-latest
    environment: production  # Require approval
    steps:
      - uses: actions/checkout@v4

      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-east-1

      - name: Deploy to ECS Production
        run: |
          aws ecs update-service \
            --cluster jackjill-production \
            --service api \
            --force-new-deployment

      - name: Run database migrations
        run: |
          pnpm db:migrate:production

      - name: Deploy frontend to Vercel Production
        run: |
          vercel deploy --prebuilt --prod --token=${{ secrets.VERCEL_TOKEN }}
```

## 4. Terraform Infrastructure

```hcl
# terraform/main.tf
terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

# VPC
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "5.0.0"

  name = "jackjill-vpc"
  cidr = "10.0.0.0/16"

  azs             = ["us-east-1a", "us-east-1b", "us-east-1c"]
  private_subnets = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  public_subnets  = ["10.0.101.0/24", "10.0.102.0/24", "10.0.103.0/24"]

  enable_nat_gateway = true
  enable_vpn_gateway = false
}

# ECS Cluster
resource "aws_ecs_cluster" "main" {
  name = "jackjill-production"

  setting {
    name  = "containerInsights"
    value = "enabled"
  }
}

# RDS Aurora PostgreSQL
resource "aws_rds_cluster" "main" {
  cluster_identifier        = "jackjill-production"
  engine                    = "aurora-postgresql"
  engine_version            = "16.1"
  database_name             = "jackandjill"
  master_username           = "jackjill_admin"
  master_password           = var.db_password
  db_subnet_group_name      = module.vpc.database_subnet_group_name
  vpc_security_group_ids    = [aws_security_group.rds.id]
  backup_retention_period   = 35
  preferred_backup_window   = "03:00-04:00"
  deletion_protection       = true
  skip_final_snapshot       = false

  serverlessv2_scaling_configuration {
    min_capacity = 2
    max_capacity = 64
  }
}

resource "aws_rds_cluster_instance" "main" {
  cluster_identifier = aws_rds_cluster.main.id
  instance_class     = "db.serverless"
  engine             = aws_rds_cluster.main.engine
}

# ElastiCache Redis
resource "aws_elasticache_cluster" "redis" {
  cluster_id           = "jackjill-redis"
  engine               = "redis"
  node_type            = "cache.r6g.large"
  num_cache_nodes      = 2
  parameter_group_name = "default.redis7"
  port                 = 6379
  subnet_group_name    = aws_elasticache_subnet_group.main.name
  security_group_ids   = [aws_security_group.redis.id]
}

# Application Load Balancer
resource "aws_lb" "main" {
  name               = "jackjill-alb"
  internal           = false
  load_balancer_type = "application"
  security_groups    = [aws_security_group.alb.id]
  subnets            = module.vpc.public_subnets
}

# ECS Service
resource "aws_ecs_service" "api" {
  name            = "api"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.api.arn
  desired_count   = 3
  launch_type     = "FARGATE"

  network_configuration {
    subnets          = module.vpc.private_subnets
    security_groups  = [aws_security_group.ecs.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.api.arn
    container_name   = "api"
    container_port   = 3000
  }

  depends_on = [aws_lb_listener.https]
}

# Auto Scaling
resource "aws_appautoscaling_target" "api" {
  max_capacity       = 20
  min_capacity       = 3
  resource_id        = "service/${aws_ecs_cluster.main.name}/${aws_ecs_service.api.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  service_namespace  = "ecs"
}

resource "aws_appautoscaling_policy" "api_cpu" {
  name               = "api-cpu-autoscaling"
  policy_type        = "TargetTrackingScaling"
  resource_id        = aws_appautoscaling_target.api.resource_id
  scalable_dimension = aws_appautoscaling_target.api.scalable_dimension
  service_namespace  = aws_appautoscaling_target.api.service_namespace

  target_tracking_scaling_policy_configuration {
    predefined_metric_specification {
      predefined_metric_type = "ECSServiceAverageCPUUtilization"
    }
    target_value       = 70.0
    scale_in_cooldown  = 300
    scale_out_cooldown = 60
  }
}
```

## 5. Monitoring & Alerting

```yaml
# datadog/monitors.yml
monitors:
  - name: "High API Error Rate"
    type: "metric alert"
    query: "avg(last_5m):avg:jackjill.api.errors{*} / avg:jackjill.api.requests{*} > 0.05"
    message: "API error rate is above 5%"
    tags: ["service:api", "team:platform"]

  - name: "Database Connection Pool Exhausted"
    type: "metric alert"
    query: "avg(last_5m):avg:jackjill.db.connections.active{*} > 80"
    message: "DB connections approaching limit"
    tags: ["service:database", "team:platform"]

  - name: "LLM API Latency High"
    type: "metric alert"
    query: "avg(last_5m):avg:jackjill.llm.latency{*} > 5000"
    message: "LLM response time > 5s"
    tags: ["service:llm", "team:ai"]

  - name: "Security: Prompt Injection Attempt"
    type: "event alert"
    query: "sources:jackjill security_events:@event_type:PROMPT_INJECTION_ATTEMPT"
    message: "Prompt injection detected! Check @conversationId"
    tags: ["security", "priority:high"]

  - name: "Payment Failure Spike"
    type: "metric alert"
    query: "sum(last_15m):sum:jackjill.payments.failed{*} > 10"
    message: "Multiple payment failures detected"
    tags: ["service:billing", "team:revenue"]
```

## 6. Backup & Disaster Recovery

| Component | Strategy | RPO | RTO |
|-----------|----------|-----|-----|
| PostgreSQL | Automated daily snapshots + PITR | 1 hour | 4 hours |
| Redis | AOF persistence + snapshot | 1 minute | 15 minutes |
| S3 | Cross-region replication | Near-zero | Near-zero |
| Application | Container images in ECR | N/A | 10 minutes |

### Disaster Recovery Runbook
```bash
# 1. Identify failure (CloudWatch alarm)
# 2. Switch DNS to standby region
aws route53 change-resource-record-sets \
  --hosted-zone-id Z123456 \
  --change-batch file://failover-to-standby.json

# 3. Promote read replica in standby
aws rds promote-read-replica \
  --db-instance-identifier jackjill-standby-1

# 4. Scale ECS in standby
aws ecs update-service \
  --cluster jackjill-standby \
  --service api \
  --desired-count 5
```

## 7. Environment Configuration

```bash
# .env.production (stored in AWS Secrets Manager)
NODE_ENV=production

# Database
DATABASE_URL=postgresql://...:5432/jackandjill
DATABASE_POOL_SIZE=20

# Redis
REDIS_URL=rediss://...:6379
REDIS_POOL_SIZE=10

# Auth
CLERK_SECRET_KEY=sk_...
CLERK_PUBLISHABLE_KEY=pk_...
JWT_SECRET=...

# AI/ML
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

# Search
OPENSEARCH_URL=https://...us-east-1.es.amazonaws.com

# Storage
S3_BUCKET=jackjill-production-assets
S3_REGION=us-east-1

# Email
SENDGRID_API_KEY=SG...

# Monitoring
DATADOG_API_KEY=...
POSTHOG_KEY=phc_...

# Feature flags
ENABLE_VOICE=true
ENABLE_WHATSAPP=true
ENABLE_MOCK_INTERVIEWS=true
```
