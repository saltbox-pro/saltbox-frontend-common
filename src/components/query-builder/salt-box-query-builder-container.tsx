import { ClearOutlined, SearchOutlined } from "@ant-design/icons";
import { QueryBuilderDnD } from "@react-querybuilder/dnd";
import { Button, Flex, Spin, Switch, Typography } from "antd";
import clsx from "clsx";
import { toJS } from "mobx";
import { observer } from "mobx-react-lite";
import { FC, ReactElement, useEffect, useId, useMemo, useState } from "react";
import * as ReactDnD from "react-dnd";
import * as ReactDndHtml5Backend from "react-dnd-html5-backend";
import { useTranslation } from "react-i18next";
import QueryBuilder, {
  defaultOperators,
  type CombinatorSelectorProps,
  type FullCombinator,
  type FullField,
  type FullOperator,
  type FullOptionList,
  type QueryBuilderProps,
  type RuleGroupType,
  ValueEditorProps,
  ValueSelectorProps,
} from "react-querybuilder";

import { notify } from "../../notifications";
import {
  FilterStore,
  freeTextErrorI18nKey,
  type QueryBuilderInputMode,
} from "../../store/filter-store";
import { buildFreeTextFilterJsonSchema } from "../../utils/query-builder-utils";
import { sortFilterFieldsByLabel } from "../../utils/sort-filter-fields";
import { BaseActionButton } from "../buttons/base-action-button";
import { JsonEditorField } from "../fields/json-editor-field";
import { FiltersErrorBoundary } from "../module-error-boundary/boundaries/filters-error-boundary";

import { QueryBuilderCopyFilterButton } from "./query-builder-copy-filter-button";
import { QueryBuilderNegationLabel } from "./query-builder-negation-label";
import { QueryBuilderSaltBox } from "./query-builder-salt-box/query-builder-salt-box";
import styles from "./salt-box-query-builder-container.module.css";
import {
  getFreeTextFilterJsonSchemaRegistration,
  getFreeTextFilterModelPath,
} from "./utils/free-text-filter-json-schema";
import { localizeFieldOperators, localizeOperators } from "./utils/localize-filter-operators";
import { useQueryBuilderItemCombinators } from "./utils/use-query-builder-item-combinators";

type SaltBoxQueryBuilderProps = QueryBuilderProps<
  RuleGroupType,
  FullField,
  FullOperator,
  FullCombinator
>;

const MONACO_MARKER_SEVERITY_ERROR = 8;

export type { QueryBuilderInputMode };

type SaltBoxQueryBuilderContainerProps = {
  filterStore?: FilterStore;
  className?: string;
  additionalButtons?: ReactElement;
  hideButtons?: boolean;
  showCopyFilterButton?: boolean;
  enableFreeTextMode?: boolean;
  enableItemCombinators?: boolean;
  freeTextEditorHeight?: number;
  controlElements?: {
    valueEditor?: FC<ValueEditorProps>;
    valueSelector?: FC<ValueSelectorProps>;
    combinatorSelector?: FC<CombinatorSelectorProps>;
  };
  getDefaultField?: (fields: FullOptionList<FullField>) => string;
  onAddRule?: SaltBoxQueryBuilderProps["onAddRule"];
  prepareQueryChange?: (query: RuleGroupType) => RuleGroupType;
  queryBuilderContext?: Record<string, unknown>;
  onSearchButtonClick?: () => void;
  onResetButtonClick?: () => void;
  searchLoading: boolean;
  isFilterButton?: boolean;
};

export const SaltBoxQueryBuilderContainer = (props: SaltBoxQueryBuilderContainerProps) => (
  <FiltersErrorBoundary>
    <SaltBoxQueryBuilderContainerContent {...props} />
  </FiltersErrorBoundary>
);

const SaltBoxQueryBuilderContainerContent = observer((props: SaltBoxQueryBuilderContainerProps) => {
  const { t, i18n } = useTranslation("common");
  const editorInstanceId = useId();
  const [queryBuilderId, setQueryBuilderId] = useState(0);
  const filterStore = props.filterStore;
  const enableFreeTextMode = props.enableFreeTextMode ?? false;
  const enableItemCombinators = props.enableItemCombinators ?? false;
  const freeTextEditorHeight = props.freeTextEditorHeight ?? 240;
  const showActions = !props.hideButtons || enableFreeTextMode;
  const itemCombinators = useQueryBuilderItemCombinators(enableItemCombinators);

  const freeTextModelPath = getFreeTextFilterModelPath(
    editorInstanceId,
    filterStore?.filtersRevision ?? 0,
    queryBuilderId
  );
  const filterSchema = filterStore?.filterSchema;
  const freeTextSchemaBody = useMemo(
    () => (filterStore ? buildFreeTextFilterJsonSchema(toJS(filterSchema)) : undefined),
    [filterStore, filterSchema]
  );
  const freeTextJsonSchema = useMemo(
    () =>
      freeTextSchemaBody
        ? getFreeTextFilterJsonSchemaRegistration(freeTextSchemaBody, freeTextModelPath)
        : undefined,
    [freeTextSchemaBody, freeTextModelPath]
  );
  const queryBuilderFields = useMemo(
    () =>
      localizeFieldOperators(sortFilterFieldsByLabel(toJS(filterSchema) ?? [], i18n.language), t),
    [filterSchema, i18n.language, t]
  );

  const getQueryBuilderKey = () => {
    if (!filterStore) {
      return `empty-${queryBuilderId}`;
    }

    if (props.isFilterButton) {
      const rulesJSON = JSON.stringify(filterStore.currentFilters.rules);
      return `rules-${queryBuilderId}-${rulesJSON}`;
    }

    const isEmpty = !filterStore.currentFilters.rules.length;
    return `${isEmpty ? "empty-" : "loaded-"}${queryBuilderId}-${filterStore.builderRemountRevision}`;
  };

  const handleSearchClick = () => {
    if (!filterStore) {
      return;
    }

    const committed = filterStore.commitPendingInput();
    if (committed.ok === false) {
      notify.error(t(freeTextErrorI18nKey(committed.reason)));
      return;
    }

    filterStore.handleSearch();
    filterStore.resetInputMode();
    props.onSearchButtonClick?.();
  };

  const handleResetClick = () => {
    filterStore?.handleResetFilters();
    props.onResetButtonClick?.();
    setQueryBuilderId((prev) => prev + 1);
  };

  const handleInputModeChange = (mode: QueryBuilderInputMode) => {
    if (!filterStore) {
      return;
    }

    const switched = filterStore.switchInputMode(mode);
    if (switched.ok === false) {
      notify.error(t(freeTextErrorI18nKey(switched.reason)));
    }
  };

  useEffect(() => {
    if (!filterStore) {
      return;
    }

    setQueryBuilderId((prev) => prev + 1);
  }, [filterStore]);

  const itemGroupContext = useMemo(
    () => ({
      itemGroupQuery: filterStore ? toJS(filterStore.currentFilters) : undefined,
      ...props.queryBuilderContext,
    }),
    [
      filterStore,
      filterStore?.currentFilters,
      filterStore?.filtersRevision,
      props.queryBuilderContext,
    ]
  );

  if (!filterStore) {
    return null;
  }

  const handleQueryChange = (query: RuleGroupType) => {
    const nextQuery = props.prepareQueryChange?.(query) ?? query;
    filterStore.handleFiltersChange(nextQuery, { remountBuilder: nextQuery !== query });
  };

  const isFreeTextMode = enableFreeTextMode && filterStore.inputMode === "free-text";

  return (
    <Spin
      spinning={filterStore.isLoading}
      wrapperClassName={clsx(styles.queryBuilderContainer, props.className)}
      style={{ maxHeight: "none" }}
    >
      <div inert={filterStore.isLoading}>
        {isFreeTextMode ? (
          <div className={styles.freeTextEditor}>
            <JsonEditorField
              key={freeTextModelPath}
              path={freeTextModelPath}
              jsonSchema={freeTextJsonSchema}
              value={filterStore.freeTextQuery}
              onChange={filterStore.setFreeTextQuery}
              onValidate={(markers) => {
                filterStore.setFreeTextHasValidationErrors(
                  markers.some((marker) => marker.severity >= MONACO_MARKER_SEVERITY_ERROR)
                );
              }}
              height={freeTextEditorHeight}
            />
            {filterStore.freeTextBlockingErrorReason && (
              <Typography.Text type="danger" role="alert">
                {t(freeTextErrorI18nKey(filterStore.freeTextBlockingErrorReason))}
              </Typography.Text>
            )}
          </div>
        ) : (
          <QueryBuilderDnD dnd={{ ...ReactDnD, ...ReactDndHtml5Backend }}>
            <QueryBuilderSaltBox>
              <QueryBuilder
                key={getQueryBuilderKey()}
                fields={queryBuilderFields}
                operators={localizeOperators(defaultOperators, t)}
                showNotToggle={enableItemCombinators}
                combinators={itemCombinators}
                enableMountQueryChange={!props.prepareQueryChange}
                defaultQuery={toJS(filterStore.currentFilters)}
                onQueryChange={handleQueryChange}
                context={itemGroupContext}
                controlClassnames={{
                  queryBuilder: `${styles.queryBuilder} queryBuilder-branches`,
                }}
                controlElements={{ ...props.controlElements, notToggle: QueryBuilderNegationLabel }}
                getDefaultField={props.getDefaultField}
                onAddRule={props.onAddRule}
                translations={{
                  addGroup: {
                    label: t("query-builder.add-group"),
                    title: t("query-builder.add-group-title"),
                  },
                  addRule: {
                    label: t("query-builder.add-rule"),
                    title: t("query-builder.add-rule-title"),
                  },
                  removeRule: {
                    label: t("query-builder.remove-rule"),
                    title: t("query-builder.remove-rule-title"),
                  },
                  removeGroup: {
                    label: t("query-builder.remove-group"),
                    title: t("query-builder.remove-group-title"),
                  },
                }}
              />
            </QueryBuilderSaltBox>
          </QueryBuilderDnD>
        )}
        {showActions && (
          <Flex
            justify={props.hideButtons ? "flex-end" : "space-between"}
            align="center"
            className={styles.actionsRow}
          >
            {!props.hideButtons && (
              <Button
                disabled={!filterStore.isSearchEnabled}
                loading={props.searchLoading}
                onClick={handleSearchClick}
                icon={<SearchOutlined />}
                type="primary"
              >
                {t("actions.search")}
              </Button>
            )}
            <div className={styles.buttons}>
              {enableFreeTextMode && (
                <label className={styles.modeSwitch}>
                  <span>{t("query-builder.mode-free-text")}</span>
                  <Switch
                    size="small"
                    checked={filterStore.inputMode === "free-text"}
                    onChange={(checked) => handleInputModeChange(checked ? "free-text" : "builder")}
                  />
                </label>
              )}
              {!props.hideButtons && (
                <>
                  {props.showCopyFilterButton && (
                    <QueryBuilderCopyFilterButton filterStore={filterStore} size="middle" />
                  )}
                  <BaseActionButton
                    color="danger"
                    size="middle"
                    disabled={
                      filterStore.inputMode === "free-text"
                        ? filterStore.freeTextQuery.trim() === "{}" ||
                          filterStore.freeTextQuery.trim() === ""
                        : filterStore.currentFilters.rules.length === 0
                    }
                    onClick={handleResetClick}
                    icon={<ClearOutlined />}
                    title={t("actions.reset")}
                  />
                  {props?.additionalButtons}
                </>
              )}
            </div>
          </Flex>
        )}
      </div>
    </Spin>
  );
});
