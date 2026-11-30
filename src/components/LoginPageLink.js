import React from "react";
import { Box, Button, Divider, Typography } from "@material-ui/core";
import { useTranslations, useHistory } from "@openimis/fe-core";
import { ROUTE_HOME } from "../constants";

/** Contributed to the login page (`core.LoginPage`): the empanelment section is reachable before logging in. */
export default function LoginPageLink() {
  const history = useHistory();
  const { formatMessage } = useTranslations("empanelment");
  // hidden on the login page for now: remove the `false &&` to show the empanelment link again
  return (
    <>
      {false && (
        <Box mt={2}>
          <Divider />
          <Box mt={2} textAlign="center">
            <Typography variant="caption" color="textSecondary" component="div" gutterBottom>
              {formatMessage("loginLink.hint")}
            </Typography>
            <Button fullWidth variant="outlined" color="primary" onClick={() => history.push(`/${ROUTE_HOME}`)}>
              {formatMessage("loginLink")}
            </Button>
          </Box>
        </Box>
      )}
    </>
  );
}
