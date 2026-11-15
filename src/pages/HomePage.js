import React from "react";
import { Box, Button, Typography } from "@material-ui/core";
import { useTranslations, useHistory } from "@openimis/fe-core";
import PublicLayout from "../components/PublicLayout";
import { getSession } from "../api";
import { ROUTE_APPLICATIONS, ROUTE_AUTH, ROUTE_TRACK } from "../constants";

export default function HomePage() {
  const history = useHistory();
  const { formatMessage } = useTranslations("empanelment");
  const apply = () => history.push(`/${getSession()?.token ? ROUTE_APPLICATIONS : ROUTE_AUTH}`);
  return (
    <PublicLayout title={formatMessage("home.title")}>
      <Typography paragraph>{formatMessage("home.intro")}</Typography>
      <Box mb={3}>
        {[1, 2, 3, 4, 5].map((i) => (
          <Typography key={i} variant="body2" color="textSecondary">
            {formatMessage(`home.step${i}`)}
          </Typography>
        ))}
      </Box>
      <Button variant="contained" color="primary" onClick={apply} style={{ marginRight: 12 }}>
        {formatMessage("home.apply")}
      </Button>
      <Button variant="outlined" color="primary" onClick={() => history.push(`/${ROUTE_TRACK}`)}>
        {formatMessage("home.track")}
      </Button>
    </PublicLayout>
  );
}
