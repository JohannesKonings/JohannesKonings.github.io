---
title: A read-only AWS ops bot with Cursor OIDC
date: "2026-11-28 12:30:00"
published: false
summary: AWS Ops assumes a read-only IAM role with Cursor OIDC. A CloudWatch alarm wakes it, and it reports a cause without changing anything.
categories: aws
cover_image: ./cover-image.png
tags:
  - cdk
  - iam
  - oidc
  - cursor
keywords:
  - Cursor OIDC
---

AWS Ops is a Grok Bot that investigates my AWS account and reports back in chat. It gets credentials with Cursor OIDC, assumes one read-only role, and never changes AWS. I verified the path on 28 November 2026: a CloudWatch alarm woke the bot, and a later real failure did too.

The infrastructure is the merged pull request [Read-only IAM role for Grok Bot via Cursor OIDC](https://github.com/JohannesKonings/tanstack-aws/pull/149). Account-specific values stay in the `envs` secret in `us-east-2`. They are not in the repository.

## From alarm to report

![Sequence from a CloudWatch alarm through EventBridge and the AWS Ops bot to a chat report. The read-only boundary is the STS and IAM role.](./aws-ops-flow.png)

1. A CloudWatch alarm in `us-east-2` enters `ALARM`.
2. EventBridge rule `GrokBotAlarmStateChange` matches `CloudWatch Alarm State Change` with `state.value` `ALARM`.
3. The rule POSTs the event to the Grok Bot routine "AWS alarm investigation". The bot treats that body as untrusted data.
4. AWS Ops assumes `GrokBotOpsReadOnlyRole`, checks the alarm, and reads metrics, CloudWatch Logs Insights, X-Ray, and recent CloudFormation deployments.
5. It replies with what fired, the evidence, a likely cause, a suggested fix, and how urgent it is.

![Event pattern for rule GrokBotAlarmStateChange: CloudWatch Alarm State Change, state ALARM.](./6-eventbridge-pattern.png)

The target is API destination `GrokBotAlarmWebhook`. The endpoint and the bearer token are CloudFormation dynamic references to `GROK_BOT_ALARM_WEBHOOK_URL` and `GROK_BOT_ALARM_WEBHOOK_TOKEN` in `envs`. EventBridge retries for 24 hours (185 attempts), then sends the event to queue `GrokBotAlarmForwardingDlq`. Only alarms in `us-east-2` are forwarded. Billing alarms in `us-east-1` are not. The rule matches every alarm in the region, not a named list.

![Target of rule GrokBotAlarmStateChange: API destination GrokBotAlarmWebhook, a dead-letter queue, and a 24 hour retry policy.](./7-eventbridge-targets.png)

The routine tells the bot to investigate and not to change anything. It may suggest commands or CDK changes. I run those myself.

![Grok Bot routine "AWS alarm investigation", with the instruction to investigate the alarm and not to change AWS.](./3-routine-webhook-instruction.png)

## Credentials without access keys

The bot does not hold an access key. [Cursor OIDC](https://cursor.com/docs/cloud-agent/identity) mints a token whose issuer is `https://api.cursor.com` and whose audience is `sts.amazonaws.com`. The bot sends that token to STS:

```bash
aws sts assume-role-with-web-identity \
  --role-arn "$GROK_BOT_OPS_READ_ONLY_ROLE_ARN" \
  --role-session-name grok-bot-ops \
  --web-identity-token "$CURSOR_OIDC_TOKEN" \
  --duration-seconds 3600
```

`AccountSetupStack` in `us-east-1` imports the OIDC provider for `https://api.cursor.com` and creates `GrokBotOpsReadOnlyRole`. The session lasts one hour. Trust is `sts:AssumeRoleWithWebIdentity` with two `StringEquals` conditions: `api.cursor.com:aud` is `sts.amazonaws.com`, and `api.cursor.com:sub` is the exact subject in `API_CURSOR_SUB`. A wildcard, a question mark, or whitespace fails synthesis. The role sits next to `GitHubActionsCdkDeployRole`, which still trusts `repo:JohannesKonings/tanstack-aws:*`.

![Trust policy of GrokBotOpsReadOnlyRole: federated api.cursor.com, audience sts.amazonaws.com, and one exact subject.](./5-iam-trust-policy.png)

The subject on the token this bot mints is the Cursor user, not the bot. The trust policy has no per-bot condition, so any bot that can mint a token for that subject can assume the role. That is why the role stays read-only.

## What the role can read

The role has the AWS managed policy `ReadOnlyAccess`, plus two small statements:

- Cost Explorer: `ce:Get*`, `ce:Describe*`, and `ce:List*`.
- CloudFormation drift: `cloudformation:DetectStackDrift` and `cloudformation:DetectStackResourceDrift` on stacks in this account. Starting a drift check does not change the stack.

An explicit deny blocks the reads that would return secret or data-plane values: Secrets Manager secret values, SSM parameter values, `kms:Decrypt`, EC2 passwords, ECR authorization tokens, S3 object bytes, DynamoDB items, the RDS Data API, the Redshift Data API, and Lambda function code and configuration. Describe and list stay allowed, including `secretsmanager:DescribeSecret` and `secretsmanager:ListSecrets`. Log groups here use the default CloudWatch Logs encryption, so the missing `kms:Decrypt` does not hide them. A log group encrypted with a customer key would be unreadable.

The first call after assuming the role is `DescribeAlarms`, to confirm the credentials and to read the alarm that fired.

## A manual alarm, then a real failure

`SFN-Alarm` is the single alarm from [One CloudWatch alarm for many resources](https://johanneskonings.dev/blog/2025-12-13-cdk-monitor-multiple-resources-using-single-alarm/). It watches `ExecutionsFailed` across Step Functions state machines. I forced it to `ALARM` from CloudShell:

```bash
aws cloudwatch set-alarm-state \
  --alarm-name "SFN-Alarm" \
  --state-value ALARM \
  --state-reason "Manually setting alarm to ALARM state for testing" \
  --region us-east-2
```

![CloudWatch alarms in us-east-2, with SFN-Alarm in ALARM, and the set-alarm-state command in CloudShell.](./1-cloudwatch-alarm-cloudshell.png)

AWS Ops answered within a minute. `ExecutionsFailed` had no data points for about 25 hours, and neither of the two state machines had a failed execution. It called the alarm a manual test. A second `set-alarm-state` got the same answer.

![AWS Ops reporting that the SFN-Alarm transition was a manual test, with no failed executions behind it.](./2-aws-ops-alarm-report.png)

Later the same day the alarm fired for a real execution. A state machine in `StackMain` contains only a Fail state, so every run fails. I started it from the console at 12:21 PM PST. It failed after 38 ms. `SFN-Alarm` went to `ALARM` at 12:22 PM PST. CloudTrail showed the console start. The bot suggested removing that state machine, or excluding it from the `SFN-Alarm` query.

![A Step Functions execution that failed because the state machine's only state is Fail.](./8-stepfunctions-failed.png)

![AWS Ops reporting the real SFN-Alarm: a Fail-only state machine, started from the console, failed after 38 ms.](./9-aws-ops-real-failure.png)

I also asked, outside the alarm path, how many Lambda functions are in `us-east-2`. AWS Ops counted 26: 10 on `nodejs26.x`, 10 on `nodejs24.x`, 3 on `nodejs22.x`, and 3 on `python3.13`. An earlier count was 33. The missing 7 left with a deleted branch stack, the same cleanup described in [Ephemeral stacks, and how to clean them up](https://johanneskonings.dev/blog/2025-06-14-aws-cdk-ephemeral-stacks-cleanup/). Workloads run in `us-east-2`, and global stacks in `us-east-1`. A service control policy blocks other regions, which the bot reported when it looked.

![AWS Ops answering how many Lambda functions are in us-east-2, with a breakdown by runtime.](./4-aws-ops-lambda-question.png)

## What is not built yet

The daily check from the earlier draft is not scheduled. There is no second role for write actions, and there is no way in this trust policy to pin the role to one bot. A subject that identified the bot would make a narrower role possible. Until then, write access stays off.

## Sources

- [Read-only IAM role for Grok Bot via Cursor OIDC](https://github.com/JohannesKonings/tanstack-aws/pull/149)
- [Cursor cloud agent identity](https://cursor.com/docs/cloud-agent/identity)
- [One CloudWatch alarm for many resources](https://johanneskonings.dev/blog/2025-12-13-cdk-monitor-multiple-resources-using-single-alarm/)
