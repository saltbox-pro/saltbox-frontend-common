import { CloseOutlined } from "@ant-design/icons";
import { Badge, Button, Divider, Flex, Tooltip, theme } from "antd";
import { useTranslation } from "react-i18next";

export type PageSelectionSummaryProps = {
  count: number;
  pageCount: number;
  onClear: () => void;
};

export function PageSelectionSummary({ count, pageCount, onClear }: PageSelectionSummaryProps) {
  const { t } = useTranslation("common");
  const { token } = theme.useToken();
  const clearLabel = t("selected-items-counter.clear-selection");

  return (
    <Flex
      align="center"
      gap={token.marginXS}
      style={{
        minHeight: token.controlHeight,
        paddingInline: `${token.paddingSM}px ${token.paddingXXS}px`,
        border: `1px solid ${token.colorBorder}`,
        borderRadius: token.borderRadius,
      }}
    >
      <Flex align="center" role="status">
        <Flex align="center" gap={6}>
          {t("selected-items-counter.selected")}
          <Badge count={count} overflowCount={Infinity} color={token.colorPrimary} />
        </Flex>
        <Divider type="vertical" />
        <Flex align="center" gap={6}>
          {t("selected-items-counter.selected-on-page")}
          <Badge
            count={pageCount}
            showZero
            overflowCount={Infinity}
            color={token.colorFillSecondary}
            style={{ color: token.colorText }}
          />
        </Flex>
      </Flex>
      <Tooltip title={clearLabel} trigger={["hover", "focus"]}>
        <Button
          type="text"
          size="small"
          icon={<CloseOutlined />}
          aria-label={clearLabel}
          style={{ marginRight: 0, color: token.colorTextSecondary }}
          onClick={onClear}
        />
      </Tooltip>
    </Flex>
  );
}
