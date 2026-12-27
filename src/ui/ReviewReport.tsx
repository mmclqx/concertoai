/**
 * Reviewer Agent 审查报告渲染组件（v2.1 M5）。
 *
 * 将 ReviewReport 渲染为 ANSI 彩色终端输出。
 */

import { Box, Text } from 'ink';
import type { FC } from 'react';

import { fmt, t } from '../i18n';
import { formatTestStatus, incompleteReasonText } from '../reviewer';
import type { ReviewReport } from '../reviewer/types';
import { ALL_DIMENSIONS, incompleteCount, isReviewIncomplete } from '../reviewer/types';

interface ReviewReportProps {
  report: ReviewReport;
}

export const ReviewReportView: FC<ReviewReportProps> = ({ report }) => {
  const critical = report.issues.filter((i) => i.severity === 'critical');
  const medium = report.issues.filter((i) => i.severity === 'medium');
  const suggestions = report.issues.filter((i) => i.severity === 'suggestion');
  // K16：审查不完整时不许说「未发现明显问题」（TUI 与 CLI 同口径）
  const incomplete = isReviewIncomplete(report);
  const missingDimensions = incompleteCount(report);

  return (
    <Box flexDirection="column">
      <Text bold>{t().reviewer.reportTitle}</Text>
      <Text dimColor>──────────────────────────────</Text>

      <Box flexDirection="column" marginY={1}>
        <Text>{fmt(t().reviewer.reportScope, { scope: report.scope })}</Text>
        <Text>{fmt(t().reviewer.reportTime, { time: report.timestamp })}</Text>
        <Text>{fmt(t().reviewer.reportTestLine, { status: formatTestStatus(report) })}</Text>
        <Text>
          {fmt(t().reviewer.reportSeverityLine, {
            critical: critical.length,
            medium: medium.length,
            suggestion: suggestions.length,
          })}
        </Text>
      </Box>

      {incomplete && (
        <Box flexDirection="column" marginY={1}>
          <Text bold color="yellow">
            {fmt(t().reviewer.reportIncomplete, {
              done: ALL_DIMENSIONS.length - missingDimensions,
              total: ALL_DIMENSIONS.length,
            })}
          </Text>
          <Text dimColor>{t().reviewer.reportIncompleteHint}</Text>
          {(report.incomplete ?? []).map((item) => (
            <Text key={item.group} color="yellow">
              {fmt(t().reviewer.reportIncompleteItem, {
                dimensions: item.dimensions.join(' / '),
                reason: incompleteReasonText(item.reason),
                detail: item.detail,
              })}
            </Text>
          ))}
        </Box>
      )}

      {report.issues.length === 0 &&
        (incomplete ? (
          <Text color="yellow">{t().reviewer.reportNoIssuesIncomplete}</Text>
        ) : (
          <Text color="green">{t().reviewer.reportClean}</Text>
        ))}

      {critical.length > 0 && (
        <Box flexDirection="column" marginY={1}>
          <Text bold color="red">
            {fmt(t().reviewer.reportCriticalTitle, { count: critical.length })}
          </Text>
          {critical.map((issue) => (
            <Box
              key={`${issue.file}:${issue.line ?? 0}:${issue.title}`}
              flexDirection="column"
              marginLeft={2}
            >
              <Text color="red">
                [{issue.dimension}] {issue.file}
                {issue.line !== undefined ? `:${issue.line}` : ''} — {issue.title}
              </Text>
              <Text dimColor>{issue.description}</Text>
            </Box>
          ))}
        </Box>
      )}

      {medium.length > 0 && (
        <Box flexDirection="column" marginY={1}>
          <Text bold color="yellow">
            {fmt(t().reviewer.reportMediumTitle, { count: medium.length })}
          </Text>
          {medium.map((issue) => (
            <Box
              key={`${issue.file}:${issue.line ?? 0}:${issue.title}`}
              flexDirection="column"
              marginLeft={2}
            >
              <Text color="yellow">
                [{issue.dimension}] {issue.file}
                {issue.line !== undefined ? `:${issue.line}` : ''} — {issue.title}
              </Text>
              <Text dimColor>{issue.description}</Text>
            </Box>
          ))}
        </Box>
      )}

      {suggestions.length > 0 && (
        <Box flexDirection="column" marginY={1}>
          <Text bold color="green">
            {fmt(t().reviewer.reportSuggestionTitle, { count: suggestions.length })}
          </Text>
          {suggestions.map((issue) => (
            <Box
              key={`${issue.file}:${issue.line ?? 0}:${issue.title}`}
              flexDirection="column"
              marginLeft={2}
            >
              <Text color="green">
                [{issue.dimension}] {issue.file}
                {issue.line !== undefined ? `:${issue.line}` : ''} — {issue.title}
              </Text>
              <Text dimColor>{issue.description}</Text>
            </Box>
          ))}
        </Box>
      )}

      <Box flexDirection="column" marginY={1}>
        <Text bold>{t().reviewer.reportSummaryTitle}</Text>
        {ALL_DIMENSIONS.map((dim) => {
          const s = report.summary[dim];
          if (s.critical + s.medium + s.suggestion === 0) return null;
          return (
            <Text key={dim}>
              {dim}: 🔴{s.critical} 🟡{s.medium} 🟢{s.suggestion}
            </Text>
          );
        })}
      </Box>

      {report.fixResult !== undefined && (
        <Box flexDirection="column" marginY={1}>
          {/* v5.9 T1.2：修复结果区块复用既有 fixResultTitle / fixResultLine（zh 逐字一致） */}
          <Text bold>{t().reviewer.fixResultTitle}</Text>
          <Text>
            {fmt(t().reviewer.fixResultLine, {
              fixed: report.fixResult.fixed,
              manual: report.fixResult.manual,
              rolledBack: report.fixResult.rolledBack,
            })}
          </Text>
          {report.fixResult.items.map((item) => {
            const loc = `${item.issue.file}${item.issue.line !== undefined ? `:${item.issue.line}` : ''}`;
            const icon = item.status === 'fixed' ? '✅' : item.status === 'rolledback' ? '❌' : '⚠';
            // v5.9 T1.2：逐条修复行走 reportFixItem / reportFixItemReason
            // （**没有**复用 fixItemFixed / fixItemRolledBack / fixItemManual —— 那三条的 zh 文案
            //  与本组件今天的屏上输出不一致，复用会改变 zh 渲染）
            const reason =
              item.reason !== undefined
                ? fmt(t().reviewer.reportFixItemReason, { reason: item.reason })
                : '';
            return (
              <Box
                key={`${item.issue.file}:${item.issue.line ?? 0}:${item.issue.title}:${item.status}`}
                marginLeft={2}
              >
                <Text>
                  {fmt(t().reviewer.reportFixItem, {
                    icon,
                    location: loc,
                    title: item.issue.title,
                    reason,
                  })}
                </Text>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};
