import React from "react";
import { useSelector } from "react-redux";
import { LocalHospital, VerifiedUser } from "@material-ui/icons";
import { MainMenuContribution, useTranslations } from "@openimis/fe-core";
import { RIGHT_EMPANELMENT_VIEW, ROUTE_STAFF_APPLICATIONS, ROUTE_STAFF_FACILITIES } from "../constants";

/** The HIB menu entry: only for users with the right to view the empanelment applications. */
export default function EmpanelmentMainMenu(props) {
  const { formatMessage } = useTranslations("empanelment");
  const rights = useSelector((s) => s.core?.user?.i_user?.rights) || [];
  if (!rights.includes(RIGHT_EMPANELMENT_VIEW) && !rights.includes(String(RIGHT_EMPANELMENT_VIEW))) return null;
  return (
    <MainMenuContribution
      {...props}
      header={formatMessage("mainMenu")}
      icon={<LocalHospital />}
      entries={[
        { id: "empanelment.applications", text: formatMessage("mainMenu.applications"), icon: <LocalHospital />, route: `/${ROUTE_STAFF_APPLICATIONS}` },
        { id: "empanelment.facilities", text: formatMessage("mainMenu.facilities"), icon: <VerifiedUser />, route: `/${ROUTE_STAFF_FACILITIES}` },
      ]}
      menuId="EmpanelmentMainMenu"
    />
  );
}
