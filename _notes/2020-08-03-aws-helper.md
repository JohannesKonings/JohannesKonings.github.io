---
layout: note
title: AWS helper
date: "2020-08-03 08:15:18"
updated: "2026-12-07T12:00:00.000Z"
published: true
summary: Helper tools for AWS, from Lambda and DynamoDB to security, CDK, and account operations.
categories: tools
thumbnail: fa-bookmark-o
tags:
  - aws
---

# AWS helper tools

Disclaimer: This article contains helper tools for AWS and will be updated from time to time

## Infos

[awsgeek](https://www.awsgeek.com/)

[A History of Amazon Web Services (AWS)](https://www.awsgeek.com/AWS-History/)

[AWS Security Documentation](https://docs.aws.amazon.com/security/)

[AWS Quick Starts](https://aws.amazon.com/quickstart)

[The Amazon Builders' Library](https://aws.amazon.com/builders-library)

[AWS infrastructure](https://infrastructure.aws/)

[all Products](https://aws.amazon.com/products/)

[AWS Video Catalog](https://awsvideocatalog.com/)

[Servicelist](https://aws.servicelist.cloud/)

```tool
title: AWS Stash
url: https://awsstash.com/#
description: Searchable collection of AWS videos, repositories, whitepapers, blogs, and slides.
```

### Lambda

[lumigo cli](https://www.npmjs.com/package/lumigo-cli)

```tool
title: lambda-live-debugger
url: https://github.com/ServerlessLife/lambda-live-debugger
description: Remote debugger for AWS Lambda functions.
```

### DynamoDb

[Amazon DynamoDB Labs](https://amazon-dynamodb-labs.com/)

[DynamoDb Guide](https://www.dynamodbguide.com/)

[awesome-dynamodb](https://github.com/alexdebrie/awesome-dynamodb)

```tool
title: DynamoDB Extended
url: https://github.com/alexkates/dynamodb-extended
description: Chrome extension that adds query history, favorites, and automatic JSON unmarshalling to the DynamoDB console.
```

```tool
title: DynamoDB Navigator
url: https://dynamodbnavigator.com/
description: Explores, edits, and compares DynamoDB data across accounts, with credentials kept on the device.
```

```tool
title: DynamoLens
url: https://www.dynamolens.com/
github: https://github.com/rasjonell/dynamo-lens
description: Free, open-source desktop app for exploring and editing DynamoDB tables.
```

## Learning

[a cloud guru](https://acloud.guru/)

[ExamPro](https://www.exampro.co/)

[Tutorials Dojo](https://portal.tutorialsdojo.com/)

## Chrome extension

[AWS console regions color](https://chrome.google.com/webstore/detail/aws-console-regions-color/gfeaclafcmbiakopneapkbaiifnhbkng)

## Windows

[AWS Tools for Windows PowerShell](https://chocolatey.org/packages/AWSTools.Powershell)

## diagramms

[awsdiagrams.io](https://awsdiagrams.io/editor/)

```tool
title: diagrams
url: https://github.com/mingrammer/diagrams
description: Diagram-as-code library for prototyping cloud architectures.
```

```tool
title: AWS CloudFormation Diagrams
url: https://github.com/philippemerle/AWS-CloudFormation-Diagrams
description: Generates infrastructure diagrams from CloudFormation templates.
```

## icons

- https://awsicons.dev
- https://aws-icons.com/

```tool
title: AWS Icons
url: https://jameskimthing.github.io/aws-icons
github: https://github.com/jameskimthing/aws-icons
description: Site for copying AWS icons as SVG or PNG.
```

## IAM

[AWS IAM Actions](https://www.awsiamactions.io/)

```tool
title: AWS IAM Visualizer
url: https://iam-liart.vercel.app/
description: Interactive graph for reading and analyzing AWS IAM policies.
```

```tool
title: IAM Policy Autopilot
url: https://github.com/awslabs/iam-policy-autopilot
description: Drafts a baseline AWS IAM policy from application code, as a CLI and an MCP server.
```

```tool
title: IAM-SCANNER
url: https://github.com/NguyenVanHung24/IAM-SCANNER
description: Scans IAM roles and users across accounts for privilege-escalation permission combinations.
```

# Accounts

## aws nuke

Remove all resources from an AWS account.

[https://github.com/rebuy-de/aws-nuke](https://github.com/rebuy-de/aws-nuke)

```tool
title: aws-sso-cli
url: https://github.com/synfinatic/aws-sso-cli
description: CLI for using AWS IAM Identity Center from the terminal and the web console.
```

## Security

```tool
title: Threat Composer
url: https://github.com/awslabs/threat-composer
description: Threat modeling tool aimed at getting to a useful model faster.
```

```tool
title: Cloud Custodian
url: https://cloudcustodian.io/
github: https://github.com/cloud-custodian/cloud-custodian
description: Rules engine for cloud security, cost optimization, and governance.
```

```tool
title: Security Hub compliance analyzer
url: https://github.com/awslabs/security-hub-compliance-analyzer
description: Turns AWS Security Hub findings into a compliance posture and evidence artifacts.
```

```tool
title: apeman
url: https://github.com/hotnops/apeman
description: Maps attack paths through an AWS account.
```

```tool
title: my-steampipe-arsenal
url: https://github.com/gabrielsoltz/my-steampipe-arsenal
description: Steampipe queries that check AWS for exposed secrets, public exposure, and takeover risk.
```

```tool
title: Finders Keypers
url: https://github.com/FogSecurity/finders-keypers
description: Finds where AWS KMS keys are used and the blast radius of each key.
```

```tool
title: kye
url: https://github.com/zoph-io/kye
description: Checks an AWS account for external access. The project is now published as aws-trustline.
```

```tool
title: THuntCloud
url: https://github.com/fukusuket/THuntCloud
description: Docker Compose tool that loads CloudTrail logs into DuckDB and queries them in natural language.
```

```tool
title: Awseye
url: https://awseye.com/
description: OSINT service that tracks publicly accessible AWS data so exposed resources can be found.
```

```tool
title: aws-doctor
url: https://github.com/elC0mpa/aws-doctor
description: CLI that audits an AWS account for security, cost, and best-practice issues.
```

```tool
title: aws-size
url: https://www.fogsecurity.io/blog/aws-size-release
github: https://github.com/FogSecurity/aws-size
description: Open-source tool that reports hard-to-see AWS size limits such as IAM policies and SCPs.
```

## CDK/CloudFormation

```tool
title: cfn-teleport
url: https://github.com/udondan/cfn-teleport
description: CLI for moving CloudFormation resources across stacks and within a stack.
```

```tool
title: aws-cdk-starter-kit
url: https://github.com/dannysteenman/aws-cdk-starterkit
description: Production-ready AWS CDK TypeScript starter kit with OIDC authentication and CI/CD.
```

```tool
title: CDK Booster
url: https://www.cdkbooster.com/
description: Speeds up AWS CDK bundling of TypeScript and JavaScript Lambda handlers.
```

```tool
title: delstack
url: https://github.com/go-to-k/delstack
description: CLI that deletes CloudFormation and CDK stacks, including ones stuck on undeletable resources.
```

```tool
title: cdk-dashboard
url: https://www.npmjs.com/package/cdk-dashboard
github: https://github.com/vpr1995/cdk-dashboard
description: CDK construct that creates CloudWatch dashboards from CDK stacks.
```

```tool
title: Force deleting a CloudFormation stack
url: https://dev.to/aws-heroes/zero-orphaned-resources-force-deleting-any-cloudformation-stack-3b1h
description: Walkthrough, from the delstack project, of force-deleting CloudFormation stacks stuck in DELETE_FAILED.
```

## Observability

```tool
title: salmon
url: https://github.com/Soname-Solutions/salmon
description: Alerts and monitoring toolkit from Soname Solutions.
```

```tool
title: aws-observability
url: https://github.com/aws-observability
description: GitHub organization for AWS observability projects, including OpenTelemetry distributions.
```

```tool
title: slic-watch
url: https://github.com/fourTheorem/slic-watch
description: Alarms and dashboards for Serverless Framework, SAM, CDK, and CloudFormation.
```

```tool
title: aws-client-monitor
url: https://github.com/tsypuk/aws-client-monitor
description: Monitors calls made by the AWS CLI and AWS SDKs.
```

## Dev tools

```tool
title: s3grep
url: https://github.com/dacort/s3grep
description: CLI for searching logs and other unstructured objects in S3.
```

```tool
title: taws
url: https://www.reddit.com/r/aws/s/3uddWbwPYJ
github: https://github.com/huseyinbabal/taws
description: Reddit post about taws, a terminal UI for viewing and managing AWS resources.
```

```tool
title: Emmett
url: https://event-driven-io.github.io/emmett/
github: https://github.com/event-driven-io/emmett
description: Node.js library for building event-sourced applications.
```

# misc

- https://visualsubnetcalc.com/

```tool
title: Underrated AWS tools
url: https://www.linkedin.com/posts/theburningmonk_do-you-know-any-underrated-tools-for-building-activity-7214711026749968384-AMTp
description: LinkedIn post by Yan Cui asking which AWS building tools are underrated, citing Cloud Custodian and cdk-nag.
```

## Tools

```tool
title: MintKeep
url: https://mintkeep.dev/
github: https://github.com/rehanvdm/mintkeep
description: Desktop app for AWS access: an encrypted vault for profiles, one-click console sign-in, and coding agents must ask for short-lived, scoped credentials. Free and open source.
```
