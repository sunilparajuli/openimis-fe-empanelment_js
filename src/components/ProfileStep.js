import React, { useEffect, useState } from "react";
import { Grid, MenuItem, TextField } from "@material-ui/core";
import { useTranslations } from "@openimis/fe-core";
import { api } from "../api";

const TEXT = [
  ["name", "profile.name", 12],
  ["contact_number", "profile.contactNumber", 4],
  ["official_email", "profile.officialEmail", 4],
  ["approved_beds", "profile.approvedBeds", 4, "number"],
  ["focal_person_name", "profile.focalPersonName", 6],
  ["focal_person_phone", "profile.focalPersonPhone", 6],
  ["pan_number", "profile.panNumber", 4],
];
// the bank details, in the order of the bank section of the health facility page
const BANK_TEXT = [
  ["bank_account_name", "profile.bankAccountName"],
  ["bank_account_number", "profile.bankAccountNumber"],
];
const bankLabel = (b) => (b.code && b.name ? `${b.code} - ${b.name}` : b.name || b.code || "");

/** The facility profile: province, district and local level come from the IMIS locations. */
export default function ProfileStep({ value, onChange, readOnly, light }) {
  const { formatMessage } = useTranslations("empanelment");
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [localLevels, setLocalLevels] = useState([]);
  const [wards, setWards] = useState([]);
  const [banks, setBanks] = useState([]);
  const [branches, setBranches] = useState([]);

  useEffect(() => {
    if (!light) api("locations/", { auth: false }).then(setProvinces).catch(() => {});
  }, [light]);
  useEffect(() => {
    if (value.province_id) api(`locations/?parent_id=${value.province_id}`, { auth: false }).then(setDistricts).catch(() => {});
    else setDistricts([]);
  }, [value.province_id]);
  useEffect(() => {
    if (value.district_id) api(`locations/?parent_id=${value.district_id}`, { auth: false }).then(setLocalLevels).catch(() => {});
    else setLocalLevels([]);
  }, [value.district_id]);
  useEffect(() => {
    if (value.local_level_id) api(`locations/?parent_id=${value.local_level_id}`, { auth: false }).then(setWards).catch(() => {});
    else setWards([]);
  }, [value.local_level_id]);

  useEffect(() => {
    if (!light) api("banks/", { auth: false }).then(setBanks).catch(() => {});
  }, [light]);
  useEffect(() => {
    if (value.bank_id) api(`bank-branches/?bank_id=${value.bank_id}`, { auth: false }).then(setBranches).catch(() => {});
    else setBranches([]);
  }, [value.bank_id]);

  const pick = (idField, nameField, list, reset) => (e) => {
    const id = e.target.value;
    const found = list.find((l) => l.id === id);
    onChange({ [idField]: id, [nameField]: found ? found.name : "", ...reset });
  };
  const text = (field) => (e) => onChange({ [field]: e.target.value });
  const common = { fullWidth: true, disabled: readOnly };

  if (light) {
    // an upgrade, an addition of services or a name change only identifies the facility
    return (
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6}>
          <TextField {...common} disabled label={formatMessage("profile.hfCode")} value={value.hf_code || ""} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField {...common} required label={formatMessage("profile.name")} value={value.name || ""} onChange={text("name")} />
        </Grid>
      </Grid>
    );
  }
  return (
    <Grid container spacing={2}>
      {value.application_type !== "N" && (
        <Grid item xs={12} sm={4}>
          <TextField {...common} disabled label={formatMessage("profile.hfCode")} value={value.hf_code || ""} />
        </Grid>
      )}
      <Grid item xs={12} sm={4}>
        <TextField {...common} select required label={formatMessage("profile.province")} value={value.province_id || ""}
          onChange={pick("province_id", "province_name", provinces, { district_id: null, district_name: "", local_level_id: null, local_level_name: "", ward: "" })}>
          {provinces.map((l) => <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>)}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={4}>
        <TextField {...common} select required label={formatMessage("profile.district")} value={value.district_id || ""} disabled={readOnly || !value.province_id}
          onChange={pick("district_id", "district_name", districts, { local_level_id: null, local_level_name: "", ward: "" })}>
          {districts.map((l) => <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>)}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={4}>
        <TextField {...common} select required label={formatMessage("profile.localLevel")} value={value.local_level_id || ""} disabled={readOnly || !value.district_id}
          onChange={pick("local_level_id", "local_level_name", localLevels, { ward: "" })}>
          {localLevels.map((l) => <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>)}
        </TextField>
      </Grid>
      <Grid item xs={12} sm={2}>
        {/* the wards of the chosen local level; a value that is not in the list (typed before, or filled in from the
            facility record) stays selectable */}
        <TextField {...common} select label={formatMessage("profile.ward")} value={value.ward || ""}
          disabled={readOnly || !value.local_level_id} onChange={text("ward")}>
          <MenuItem value=""><em>&nbsp;</em></MenuItem>
          {(value.ward && !wards.some((w) => w.name === value.ward) ? [{ id: "current", name: value.ward }] : [])
            .concat(wards).map((w) => <MenuItem key={w.id} value={w.name}>{w.name}</MenuItem>)}
        </TextField>
      </Grid>
      {TEXT.map(([field, label, width, type]) => (
        <Grid item xs={12} sm={width} key={field}>
          <TextField {...common} required type={type || "text"} label={formatMessage(label)}
            inputProps={type === "number" ? { min: 0 } : undefined} value={value[field] ?? ""} onChange={text(field)} />
        </Grid>
      ))}
      {/* bank details, as in the bank section of the health facility page: the bank and its branch are chosen from
          the banks of IMIS, then the account name and number */}
      <Grid item xs={12}>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField {...common} select label={formatMessage("profile.bankName")} value={value.bank_id || ""}
              onChange={pick("bank_id", "bank_name", banks, { bank_branch_id: null, bank_branch_name: "" })}>
              <MenuItem value=""><em>{formatMessage("profile.bankNone")}</em></MenuItem>
              {banks.map((b) => <MenuItem key={b.id} value={b.id}>{bankLabel(b)}</MenuItem>)}
            </TextField>
          </Grid>
          <Grid item xs={12} sm={6}>
            <TextField {...common} select label={formatMessage("profile.bankBranch")} value={value.bank_branch_id || ""}
              disabled={readOnly || !value.bank_id} onChange={pick("bank_branch_id", "bank_branch_name", branches, {})}>
              <MenuItem value=""><em>{formatMessage("profile.bankBranchNone")}</em></MenuItem>
              {branches.map((b) => <MenuItem key={b.id} value={b.id}>{bankLabel(b)}</MenuItem>)}
            </TextField>
          </Grid>
          {BANK_TEXT.map(([field, label]) => (
            <Grid item xs={12} sm={6} key={field}>
              <TextField {...common} required label={formatMessage(label)} value={value[field] ?? ""} onChange={text(field)} />
            </Grid>
          ))}
        </Grid>
      </Grid>
    </Grid>
  );
}
