import React from "react";
import { Box, Container, Link, Paper, Typography } from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import { useTranslations, useHistory } from "@openimis/fe-core";

const useStyles = makeStyles((theme) => ({
  root: { minHeight: "100vh", background: theme.palette.grey[100] },
  bar: { background: theme.palette.primary.main, color: theme.palette.primary.contrastText, padding: theme.spacing(2, 0) },
  paper: { padding: theme.spacing(3), marginTop: theme.spacing(3), marginBottom: theme.spacing(3) },
}));

/** The frame of the public pages (no IMIS menu: the visitor is not logged in). */
export default function PublicLayout({ title, children, width = "md", actions = null }) {
  const classes = useStyles();
  const history = useHistory();
  const { formatMessage } = useTranslations("empanelment");
  return (
    <div className={classes.root}>
      <div className={classes.bar}>
        <Container maxWidth={width}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">{formatMessage("home.title")}</Typography>
            <Box>
              {actions}
              <Link
                color="inherit"
                component="button"
                variant="body2"
                onClick={() => history.push("/login")}
                style={{ marginLeft: 16 }}
              >
                {formatMessage("home.backToLogin")}
              </Link>
            </Box>
          </Box>
        </Container>
      </div>
      <Container maxWidth={width}>
        <Paper className={classes.paper}>
          {title && (
            <Typography variant="h5" gutterBottom>
              {title}
            </Typography>
          )}
          {children}
        </Paper>
      </Container>
    </div>
  );
}
