import React from "react";
import { AppBar, Box, Button, Divider, Grid, Paper, Toolbar, Typography } from "@material-ui/core";
import { ExitToApp as ExitToAppIcon } from "@material-ui/icons";
import { makeStyles } from "@material-ui/core/styles";
import { useTranslations, useHistory } from "@openimis/fe-core";

// the content of a narrow page (log in, track) stays readable inside the full-width paper
const CONTENT_WIDTH = { xs: 444, sm: 600, md: 960, lg: 1280, xl: 1920 };

const useStyles = makeStyles((theme) => ({
  root: { minHeight: "100vh", background: theme.palette.background.default },
  title: { flexGrow: 1 },
  page: theme.page || { padding: theme.spacing(1) },
  paper: theme.paper?.paper || { margin: theme.spacing(1) },
  paperHeader: theme.paper?.header || { padding: theme.spacing(1) },
  headerTitle: { padding: theme.spacing(1, 2) },
  content: { padding: theme.spacing(2) },
}));

/**
 * The frame of the public pages (no IMIS menu: the visitor is not logged in), laid out as the IMIS pages: an app bar,
 * then one full-width paper with its title, a divider and the content. `width` only limits the content of a narrow
 * page; `actions` (the account of the applicant) go to the app bar.
 */
export default function PublicLayout({ title, children, width = null, actions = null }) {
  const classes = useStyles();
  const history = useHistory();
  const { formatMessage } = useTranslations("empanelment");
  const maxWidth = width && width !== "lg" && width !== "xl" ? CONTENT_WIDTH[width] : null;
  return (
    <div className={classes.root}>
      <AppBar position="static">
        <Toolbar>
          <Typography variant="h6" className={classes.title}>
            {formatMessage("home.title")}
          </Typography>
          {actions}
          <Button color="inherit" startIcon={<ExitToAppIcon />} onClick={() => history.push("/login")}>
            {formatMessage("home.backToLogin")}
          </Button>
        </Toolbar>
      </AppBar>
      <div className={classes.page}>
        <Paper className={classes.paper}>
          {title && (
            <>
              <Grid container alignItems="center" className={classes.paperHeader}>
                <Grid item xs={12} className={classes.headerTitle}>
                  <Typography variant="h6">{title}</Typography>
                </Grid>
              </Grid>
              <Divider />
            </>
          )}
          <Box className={classes.content}>
            {maxWidth ? (
              <Box maxWidth={maxWidth} mx="auto">
                {children}
              </Box>
            ) : (
              children
            )}
          </Box>
        </Paper>
      </div>
    </div>
  );
}
