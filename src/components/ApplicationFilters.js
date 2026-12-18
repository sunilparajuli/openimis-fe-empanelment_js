import React from "react";
import { Grid } from "@material-ui/core";
import { withTheme, withStyles } from "@material-ui/core/styles";
import {
  combine,
  ConstantBasedPicker,
  ControlledField,
  TextInput,
  useDebounceCb,
  withModulesManager,
} from "@openimis/fe-core";
import { APPLICATION_TYPES, CATEGORIES, MODULE_NAME, STATUSES } from "../constants";

const styles = (theme) => ({
  form: {
    padding: "0 0 10px 0",
    width: "100%",
  },
  item: {
    padding: theme.spacing(1),
  },
});

// a GraphQL string literal (quotes and backslashes escaped)
const gqlString = (v) => JSON.stringify(v);

/**
 * The filters of the empanelment lists. `withStatus`: the review queue filters on the status, the empanelled
 * facilities are always approved.
 */
const ApplicationFilters = ({ classes, filters, onChangeFilters, modulesManager, withStatus = true }) => {
  const onSearch = useDebounceCb(
    (value) =>
      onChangeFilters([{ id: "search", value, filter: value?.trim() ? `search: ${gqlString(value.trim())}` : null }]),
    modulesManager.getConf("fe-empanelment", "debounceTime", 400),
  );

  const onConstant = (id) => (value) =>
    onChangeFilters([{ id, value, filter: value ? `${id}: ${gqlString(value)}` : null }]);

  return (
    <section className={classes.form}>
      <Grid container>
        <ControlledField
          module={MODULE_NAME}
          id="ApplicationFilters.search"
          field={
            <Grid item xs={12} sm={6} md={4} className={classes.item}>
              <TextInput
                module={MODULE_NAME}
                label="staff.search"
                name="search"
                value={filters?.search?.value || ""}
                onChange={onSearch}
              />
            </Grid>
          }
        />
        {withStatus && (
          <ControlledField
            module={MODULE_NAME}
            id="ApplicationFilters.status"
            field={
              <Grid item xs={12} sm={6} md={2} className={classes.item}>
                <ConstantBasedPicker
                  module={MODULE_NAME}
                  label="status"
                  constants={STATUSES}
                  value={filters?.status?.value || null}
                  onChange={onConstant("status")}
                />
              </Grid>
            }
          />
        )}
        <ControlledField
          module={MODULE_NAME}
          id="ApplicationFilters.category"
          field={
            <Grid item xs={12} sm={6} md={3} className={classes.item}>
              <ConstantBasedPicker
                module={MODULE_NAME}
                label="category"
                constants={CATEGORIES}
                value={filters?.category?.value || null}
                onChange={onConstant("category")}
              />
            </Grid>
          }
        />
        <ControlledField
          module={MODULE_NAME}
          id="ApplicationFilters.applicationType"
          field={
            <Grid item xs={12} sm={6} md={3} className={classes.item}>
              <ConstantBasedPicker
                module={MODULE_NAME}
                label="type"
                constants={APPLICATION_TYPES}
                value={filters?.applicationType?.value || null}
                onChange={onConstant("applicationType")}
              />
            </Grid>
          }
        />
      </Grid>
    </section>
  );
};

export default combine(withTheme, withStyles(styles), withModulesManager)(ApplicationFilters);
