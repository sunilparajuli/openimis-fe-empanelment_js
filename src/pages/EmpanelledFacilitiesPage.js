import React, { Fragment, useCallback, useEffect, useState } from "react";
import {
  Box, Button, IconButton, Link, MenuItem, Paper, Table, TableBody, TableCell, TableHead, TablePagination, TableRow,
  TextField, Typography,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { ExpandLess, ExpandMore } from "@material-ui/icons";
import { useTranslations, useHistory } from "@openimis/fe-core";
import { staffGraphql } from "../api";
import { CATEGORIES, ROUTE_STAFF_APPLICATION } from "../constants";

// the latest approved application of each facility, with its profile and documents
const QUERY = `query($search: String, $category: String, $first: Int, $offset: Int) {
  empanelmentApplications(latestApproved: true, search: $search, category: $category, first: $first, offset: $offset,
      orderBy: ["-decided_at"]) {
    totalCount
    edges { node {
      uuid applicationNo name hfCode category applicationType decidedAt provinceName districtName localLevelName ward
      contactNumber officialEmail focalPersonName focalPersonPhone panNumber bankName bankBranchName
      bankAccountName bankAccountNumber approvedBeds applicantEmail
      documents { uuid typeName originalName size validUntil downloadUrl }
    } }
  }
}`;

const PROFILE = [
  ["applicantEmail", "staff.applicant"], ["contactNumber", "profile.contactNumber"],
  ["officialEmail", "profile.officialEmail"], ["focalPersonName", "profile.focalPersonName"],
  ["focalPersonPhone", "profile.focalPersonPhone"], ["panNumber", "profile.panNumber"],
  ["bankName", "profile.bankName"], ["bankBranchName", "profile.bankBranch"],
  ["bankAccountName", "profile.bankAccountName"], ["bankAccountNumber", "profile.bankAccountNumber"],
  ["approvedBeds", "profile.approvedBeds"],
];

const location = (a) => [a.provinceName, a.districtName, a.localLevelName].filter(Boolean).join(" / ");
const expired = (d) => d.validUntil && new Date(d.validUntil) < new Date(new Date().toDateString());

/** The empanelled health facilities: each facility once (its last approved application), with details and documents. */
export default function EmpanelledFacilitiesPage() {
  const history = useHistory();
  const { formatMessage } = useTranslations("empanelment");
  const [filters, setFilters] = useState({ search: "", category: "" });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [data, setData] = useState({ total: 0, rows: [] });
  const [open, setOpen] = useState({});
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const vars = { first: rowsPerPage, offset: page * rowsPerPage };
      if (filters.search.trim()) vars.search = filters.search.trim();
      if (filters.category) vars.category = filters.category;
      const res = await staffGraphql(QUERY, vars);
      setData({
        total: res.empanelmentApplications.totalCount,
        rows: res.empanelmentApplications.edges.map((e) => e.node),
      });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filters, page, rowsPerPage]);

  useEffect(() => {
    const t = setTimeout(load, 250); // the search box is typed into
    return () => clearTimeout(t);
  }, [load]);

  const set = (k) => (e) => { setPage(0); setFilters({ ...filters, [k]: e.target.value }); };
  const toggle = (uuid) => setOpen({ ...open, [uuid]: !open[uuid] });

  return (
    <Box p={2}>
      <Paper style={{ padding: 16 }}>
        <Typography variant="h6" gutterBottom>{formatMessage("facilities.title")}</Typography>
        <Box display="flex" style={{ gap: 16 }} mb={2} flexWrap="wrap">
          <TextField style={{ minWidth: 280 }} label={formatMessage("facilities.search")} value={filters.search}
            onChange={set("search")} />
          <TextField select style={{ minWidth: 220 }} label={formatMessage("staff.category")} value={filters.category}
            onChange={set("category")}>
            <MenuItem value="">{formatMessage("staff.all")}</MenuItem>
            {CATEGORIES.map((c) => <MenuItem key={c} value={c}>{formatMessage(`category.${c}`)}</MenuItem>)}
          </TextField>
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell />
              <TableCell>{formatMessage("staff.facility")}</TableCell>
              <TableCell>{formatMessage("applications.category")}</TableCell>
              <TableCell>{formatMessage("facilities.location")}</TableCell>
              <TableCell>{formatMessage("facilities.empanelledOn")}</TableCell>
              <TableCell>{formatMessage("staff.documents")}</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {data.rows.map((a) => (
              <Fragment key={a.uuid}>
                <TableRow hover>
                  <TableCell padding="checkbox">
                    <IconButton size="small" aria-label={formatMessage("staff.documents")} onClick={() => toggle(a.uuid)}>
                      {open[a.uuid] ? <ExpandLess /> : <ExpandMore />}
                    </IconButton>
                  </TableCell>
                  <TableCell>{a.name}{a.hfCode ? ` (${a.hfCode})` : ""}</TableCell>
                  <TableCell>{formatMessage(`category.${a.category}`)}</TableCell>
                  <TableCell>{location(a)}</TableCell>
                  <TableCell>{a.decidedAt ? new Date(a.decidedAt).toLocaleDateString() : ""}</TableCell>
                  <TableCell>{a.documents.length}</TableCell>
                  <TableCell>
                    <Button size="small" color="primary"
                      onClick={() => history.push(`/${ROUTE_STAFF_APPLICATION}/${a.uuid}?back=facilities`)}>
                      {formatMessage("facilities.details")}
                    </Button>
                  </TableCell>
                </TableRow>
                {open[a.uuid] && (
                  <TableRow>
                    <TableCell />
                    <TableCell colSpan={6}>
                      <Box display="flex" flexWrap="wrap" style={{ gap: 24 }} mb={1}>
                        {PROFILE.map(([field, label]) => (
                          <Box key={field} minWidth={170}>
                            <Typography variant="caption" color="textSecondary">{formatMessage(label)}</Typography>
                            <Typography variant="body2">{a[field] ?? "-"}</Typography>
                          </Box>
                        ))}
                      </Box>
                      <Typography variant="subtitle2">{formatMessage("staff.documents")}</Typography>
                      {a.documents.length === 0 && (
                        <Typography variant="body2" color="textSecondary">{formatMessage("facilities.noDocuments")}</Typography>
                      )}
                      {a.documents.map((d) => (
                        <Box key={d.uuid} py={0.5}>
                          <Typography variant="body2">
                            {d.typeName} — <Link href={d.downloadUrl} target="_blank" rel="noopener noreferrer">{d.originalName}</Link>
                            {" "}({Math.round(d.size / 1024)} KB)
                            {d.validUntil && (
                              <span style={{ color: expired(d) ? "#c62828" : undefined }}>
                                {" · "}{formatMessage("documents.validUntil")}: {d.validUntil}
                                {expired(d) ? ` (${formatMessage("facilities.expired")})` : ""}
                              </span>
                            )}
                          </Typography>
                        </Box>
                      ))}
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            ))}
            {!loading && data.rows.length === 0 && (
              <TableRow><TableCell colSpan={7}>{formatMessage("facilities.empty")}</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
        <TablePagination component="div" count={data.total} page={page} rowsPerPage={rowsPerPage}
          rowsPerPageOptions={[10, 20, 50]} onPageChange={(_, p) => setPage(p)}
          onRowsPerPageChange={(e) => { setRowsPerPage(+e.target.value); setPage(0); }} />
      </Paper>
    </Box>
  );
}
