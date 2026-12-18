import React, { useEffect, useRef, useState } from "react";
import {
  Box, Button, Chip, CircularProgress, Dialog, Divider, IconButton, List, ListItem, ListItemText, Tab, Table, TableBody,
  TableCell, TableHead, TableRow, Tabs, Tooltip, Typography,
} from "@material-ui/core";
import { Alert } from "@material-ui/lab";
import { makeStyles } from "@material-ui/core/styles";
import {
  Close as CloseIcon,
  GetApp as DownloadIcon,
  NavigateBefore as PrevIcon,
  NavigateNext as NextIcon,
  ZoomIn as ZoomInIcon,
  ZoomOut as ZoomOutIcon,
} from "@material-ui/icons";
import { useModulesManager, useTranslations } from "@openimis/fe-core";
import { MODULE_NAME } from "../constants";
import { documentKind, loadPdfJs, loadSheetJs } from "../utils/viewerLibs";
import { isExpired } from "./FacilitySearcher";

const MAX_PDF_PAGES = 60; // a longer PDF is downloaded instead of drawn page by page
const MAX_SHEET_ROWS = 1000;
const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const useStyles = makeStyles((theme) => ({
  paper: { height: "92vh", maxHeight: "92vh" },
  root: { display: "flex", height: "100%" },
  list: { width: 300, minWidth: 300, overflowY: "auto", borderRight: `1px solid ${theme.palette.divider}` },
  main: { flex: 1, display: "flex", flexDirection: "column", minWidth: 0 },
  toolbar: { display: "flex", alignItems: "center", padding: theme.spacing(1, 2), gap: theme.spacing(1) },
  toolbarTitle: { flex: 1, minWidth: 0 },
  viewer: { flex: 1, overflow: "auto", background: theme.palette.grey[200], padding: theme.spacing(2) },
  page: { display: "block", margin: "0 auto 16px", boxShadow: theme.shadows[2], background: "#fff" },
  image: { display: "block", margin: "0 auto", boxShadow: theme.shadows[2], background: "#fff" },
  sheet: { background: "#fff" },
  cell: { whiteSpace: "nowrap", maxWidth: 360, overflow: "hidden", textOverflow: "ellipsis" },
  center: { display: "flex", alignItems: "center", justifyContent: "center", height: "100%" },
}));

/** Every page of a PDF, drawn on canvases at the width of the viewer times the zoom. */
function PdfView({ data, zoom, width, classes }) {
  const containerRef = useRef(null);
  const [pages, setPages] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let pdf = null;
    (async () => {
      try {
        const lib = await loadPdfJs();
        pdf = await lib.getDocument({ data: data.slice(0) }).promise;
        if (cancelled) return;
        setPages(pdf.numPages);
        const container = containerRef.current;
        container.innerHTML = "";
        const count = Math.min(pdf.numPages, MAX_PDF_PAGES);
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        for (let n = 1; n <= count && !cancelled; n++) {
          const page = await pdf.getPage(n);
          const plain = page.getViewport({ scale: 1 });
          const cssWidth = Math.max(200, width * zoom);
          const viewport = page.getViewport({ scale: (cssWidth / plain.width) * ratio });
          const canvas = document.createElement("canvas");
          canvas.className = classes.page;
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = `${cssWidth}px`;
          canvas.style.height = `${(cssWidth * plain.height) / plain.width}px`;
          container.appendChild(canvas);
          await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => {
      cancelled = true;
      if (pdf) pdf.destroy();
    };
  }, [data, zoom, width]);

  return (
    <>
      {error && <Alert severity="error">{error}</Alert>}
      {pages > MAX_PDF_PAGES && (
        <Box mb={2}>
          <Alert severity="info">{`Only the first ${MAX_PDF_PAGES} of ${pages} pages are shown: download the file to see all.`}</Alert>
        </Box>
      )}
      <div ref={containerRef} />
    </>
  );
}

function ImageView({ blob, zoom, width, classes }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  if (!url) return null;
  return <img src={url} alt="" className={classes.image} style={{ width: Math.max(200, width * zoom) }} />;
}

/** The sheets of an Excel list, each as a table of its cells (as text). */
function ExcelView({ data, classes }) {
  const [book, setBook] = useState(null);
  const [sheet, setSheet] = useState(0);
  const [error, setError] = useState(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const XLSX = await loadSheetJs();
        const wb = XLSX.read(new Uint8Array(data), { type: "array" });
        const sheets = wb.SheetNames.map((name) => ({
          name,
          rows: XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: "", blankrows: false }),
        }));
        if (!cancelled) {
          setBook(sheets);
          setSheet(0);
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [data]);

  if (error) return <Alert severity="error">{error}</Alert>;
  if (!book) return <CircularProgress />;
  const current = book[sheet] || { rows: [] };
  const rows = current.rows.slice(0, MAX_SHEET_ROWS);
  const columns = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return (
    <Box className={classes.sheet}>
      {book.length > 1 && (
        <Tabs value={sheet} onChange={(_, v) => setSheet(v)} variant="scrollable" indicatorColor="primary">
          {book.map((s, i) => (
            <Tab key={i} label={s.name} />
          ))}
        </Tabs>
      )}
      {rows.length === 0 ? (
        <Box p={2}>
          <Typography color="textSecondary">—</Typography>
        </Box>
      ) : (
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell />
              {Array.from({ length: columns }, (_, c) => (
                <TableCell key={c} className={classes.cell}>
                  {String(rows[0][c] ?? "")}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.slice(1).map((r, i) => (
              <TableRow key={i} hover>
                <TableCell>{i + 2}</TableCell>
                {Array.from({ length: columns }, (_, c) => (
                  <TableCell key={c} className={classes.cell} title={String(r[c] ?? "")}>
                    {String(r[c] ?? "")}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {current.rows.length > MAX_SHEET_ROWS && (
        <Box p={1}>
          <Alert severity="info">{`Only the first ${MAX_SHEET_ROWS} of ${current.rows.length} rows are shown.`}</Alert>
        </Box>
      )}
    </Box>
  );
}

/**
 * Shows the documents of an application inside IMIS (no link to open): PDF pages, images and Excel lists. The signed
 * links of the documents are short-lived; when one has expired the application is fetched again (`onRefresh`) and the
 * document is loaded once more.
 */
export default function DocumentPreviewDialog({ documents, initial, onClose, onRefresh }) {
  const classes = useStyles();
  const modulesManager = useModulesManager();
  const { formatMessage, formatDateFromISO } = useTranslations(MODULE_NAME, modulesManager);
  const [index, setIndex] = useState(Math.max(0, documents.findIndex((d) => d.uuid === initial?.uuid)));
  const [zoom, setZoom] = useState(1);
  const [file, setFile] = useState(null); // { uuid, data: ArrayBuffer, blob }
  const [error, setError] = useState(null);
  const [width, setWidth] = useState(800);
  const viewerRef = useRef(null);
  const doc = documents[index];
  const kind = documentKind(doc);

  useEffect(() => {
    const measure = () => viewerRef.current && setWidth(Math.min(viewerRef.current.clientWidth - 48, 1200));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (!doc) return undefined;
    let cancelled = false;
    setFile(null);
    setError(null);
    (async () => {
      const get = (url) => fetch(url, { credentials: "include" });
      try {
        let response = await get(doc.downloadUrl);
        if (!response.ok && onRefresh) {
          // the signed link expired: fetch the application again for fresh links
          const fresh = await onRefresh();
          const again = (fresh?.documents || []).find((d) => d.uuid === doc.uuid);
          if (again) response = await get(again.downloadUrl);
        }
        if (!response.ok) throw new Error(formatMessage("preview.unavailable"));
        const blob = await response.blob();
        const data = await blob.arrayBuffer();
        if (!cancelled) setFile({ uuid: doc.uuid, data, blob });
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [doc?.uuid]);

  const download = () => {
    if (!file) return;
    const url = URL.createObjectURL(file.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = doc.originalName || "document";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const zoomStep = (dir) => {
    const i = ZOOMS.indexOf(zoom);
    setZoom(ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, i + dir))]);
  };

  const ready = file && file.uuid === doc?.uuid;
  return (
    <Dialog open fullWidth maxWidth="xl" onClose={onClose} classes={{ paper: classes.paper }}>
      <div className={classes.root}>
        <List dense className={classes.list}>
          {documents.map((d, i) => (
            <ListItem key={d.uuid} button selected={i === index} onClick={() => setIndex(i)}>
              <ListItemText
                primary={d.typeName}
                secondary={
                  <>
                    {d.originalName}
                    {isExpired(d) && (
                      <Chip size="small" color="secondary" label={formatMessage("facilities.expired")} style={{ marginLeft: 4 }} />
                    )}
                  </>
                }
              />
            </ListItem>
          ))}
        </List>
        <div className={classes.main}>
          <div className={classes.toolbar}>
            <Tooltip title={formatMessage("preview.previous")}>
              <span>
                <IconButton size="small" disabled={index === 0} onClick={() => setIndex(index - 1)}>
                  <PrevIcon />
                </IconButton>
              </span>
            </Tooltip>
            <Typography variant="body2" color="textSecondary">
              {`${index + 1} / ${documents.length}`}
            </Typography>
            <Tooltip title={formatMessage("preview.next")}>
              <span>
                <IconButton size="small" disabled={index >= documents.length - 1} onClick={() => setIndex(index + 1)}>
                  <NextIcon />
                </IconButton>
              </span>
            </Tooltip>
            <Box className={classes.toolbarTitle} ml={1}>
              <Typography variant="subtitle1" noWrap>
                {doc?.typeName}
              </Typography>
              <Typography variant="caption" color="textSecondary" noWrap display="block">
                {doc?.originalName}
                {doc?.validUntil ? ` · ${formatMessage("documents.validUntil")}: ${formatDateFromISO(doc.validUntil)}` : ""}
                {Object.entries(doc?.extra || {})
                  .map(([k, v]) => ` · ${k}: ${v}`)
                  .join("")}
              </Typography>
            </Box>
            {(kind === "pdf" || kind === "image") && (
              <>
                <Tooltip title={formatMessage("preview.zoomOut")}>
                  <span>
                    <IconButton size="small" disabled={zoom === ZOOMS[0]} onClick={() => zoomStep(-1)}>
                      <ZoomOutIcon />
                    </IconButton>
                  </span>
                </Tooltip>
                <Typography variant="body2">{`${Math.round(zoom * 100)}%`}</Typography>
                <Tooltip title={formatMessage("preview.zoomIn")}>
                  <span>
                    <IconButton size="small" disabled={zoom === ZOOMS[ZOOMS.length - 1]} onClick={() => zoomStep(1)}>
                      <ZoomInIcon />
                    </IconButton>
                  </span>
                </Tooltip>
              </>
            )}
            <Tooltip title={formatMessage("preview.download")}>
              <span>
                <IconButton size="small" disabled={!ready} onClick={download}>
                  <DownloadIcon />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title={formatMessage("preview.close")}>
              <IconButton size="small" onClick={onClose}>
                <CloseIcon />
              </IconButton>
            </Tooltip>
          </div>
          <Divider />
          <div className={classes.viewer} ref={viewerRef}>
            {error && <Alert severity="error">{error}</Alert>}
            {!error && !ready && (
              <div className={classes.center}>
                <CircularProgress />
              </div>
            )}
            {!error && ready && kind === "pdf" && <PdfView data={file.data} zoom={zoom} width={width} classes={classes} />}
            {!error && ready && kind === "image" && <ImageView blob={file.blob} zoom={zoom} width={width} classes={classes} />}
            {!error && ready && kind === "excel" && <ExcelView data={file.data} classes={classes} />}
            {!error && ready && kind === "other" && (
              <div className={classes.center}>
                <Box textAlign="center">
                  <Typography gutterBottom>{formatMessage("preview.notSupported")}</Typography>
                  <Button variant="outlined" color="primary" startIcon={<DownloadIcon />} onClick={download}>
                    {formatMessage("preview.download")}
                  </Button>
                </Box>
              </div>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
