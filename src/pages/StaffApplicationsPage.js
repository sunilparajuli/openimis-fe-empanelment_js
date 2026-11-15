import React, { useCallback, useEffect, useState } from "react";
import {
  Box, Chip, MenuItem, Paper, Table, TableBody, TableCell, TableHead, TablePagination, TableRow, TextField, Typography,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { useTranslations, useHistory } from "@openimis/fe-core";
import { staffGraphql } from "../api";
import { CATEGORIES, ROUTE_STAFF_APPLICATION, STATUSES } from "../constants";

const QUERY = `query($search: String, $status: String, $category: String, $first: Int, $offset: Int) {
  empanelmentApplications(search: $search, status: $status, category: $category, first: $first, offset: $offset) {
    totalCount
    edges { node { uuid applicationNo name category applicationType status submittedAt hfCode districtName applicantEmail } }
  }
}`;

/** The review queue of HIB: the submitted applications (drafts are not visible). */
export default function StaffApplicationsPage() {
  const history = useHistory();
  const { formatMessage } = useTranslations("empanelment");
  const [filters, setFilters] = useState({ search: "", status: "", category: "" });
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [data, setData] = useState({ total: 0, rows: [] });
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const vars = { first: rowsPerPage, offset: page * rowsPerPage };
      if (filters.search.trim()) vars.search = filters.search.trim();
      if (filters.status) vars.status = filters.status;
      if (filters.category) vars.category = filters.category;
      const res = await staffGraphql(QUERY, vars);
      setData({ total: res.empanelmentApplications.totalCount, rows: res.empanelmentApplications.edges.map((e) => e.node) });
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

  return (
    <Box p={2}>
      <Paper style={{ padding: 16 }}>
        <Typography variant="h6" gutterBottom>{formatMessage("staff.title")}</Typography>
        <Box display="flex" style={{ gap: 16 }} mb={2} flexWrap="wrap">
          <TextField style={{ minWidth: 280 }} label={formatMessage("staff.search")} value={filters.search} onChange={set("search")} />
          <TextField select style={{ minWidth: 180 }} label={formatMessage("staff.status")} value={filters.status} onChange={set("status")}>
            <MenuItem value="">{formatMessage("staff.all")}</MenuItem>
            {STATUSES.map((s) => <MenuItem key={s} value={s}>{formatMessage(`status.${s}`)}</MenuItem>)}
          </TextField>
          <TextField select style={{ minWidth: 220 }} label={formatMessage("staff.category")} value={filters.category} onChange={set("category")}>
            <MenuItem value="">{formatMessage("staff.all")}</MenuItem>
            {CATEGORIES.map((c) => <MenuItem key={c} value={c}>{formatMessage(`category.${c}`)}</MenuItem>)}
          </TextField>
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>{formatMessage("wizard.applicationNo")}</TableCell>
              <TableCell>{formatMessage("staff.facility")}</TableCell>
              <TableCell>{formatMessage("applications.category")}</TableCell>
              <TableCell>{formatMessage("applications.type")}</TableCell>
              <TableCell>{formatMessage("staff.status")}</TableCell>
              <TableCell>{formatMessage("staff.submitted")}</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.rows.map((a) => (
              <TableRow key={a.uuid} hover style={{ cursor: "pointer" }}
                onClick={() => history.push(`/${ROUTE_STAFF_APPLICATION}/${a.uuid}`)}>
                <TableCell>{a.applicationNo}</TableCell>
                <TableCell>{a.name}{a.hfCode ? ` (${a.hfCode})` : ""}</TableCell>
                <TableCell>{formatMessage(`category.${a.category}`)}</TableCell>
                <TableCell>{formatMessage(`type.${a.applicationType}`)}</TableCell>
                <TableCell><Chip size="small" label={formatMessage(`status.${a.status}`)} /></TableCell>
                <TableCell>{a.submittedAt ? new Date(a.submittedAt).toLocaleDateString() : ""}</TableCell>
              </TableRow>
            ))}
            {!loading && data.rows.length === 0 && (
              <TableRow><TableCell colSpan={6}>{formatMessage("staff.empty")}</TableCell></TableRow>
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
