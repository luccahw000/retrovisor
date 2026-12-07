"use client";

import * as React from "react";
import { motion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// Adaptado do "Project Data Table" do 21st: as colunas viram configuração
// (key, rótulo, render), então a mesma tabela serve para agentes, pipelines etc.

export type DataColumn<T> = {
  key: string;
  label: string;
  className?: string;
  render: (row: T) => React.ReactNode;
};

interface ProjectDataTableProps<T> {
  rows: T[];
  columns: DataColumn<T>[];
  visibleColumns: Set<string>;
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  isSelected?: (row: T) => boolean;
  empty?: string;
  className?: string;
}

const rowVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.04, duration: 0.25, ease: "easeInOut" },
  }),
};

export function ProjectDataTable<T>({
  rows,
  columns,
  visibleColumns,
  rowKey,
  onRowClick,
  isSelected,
  empty = "Nada encontrado.",
  className,
}: ProjectDataTableProps<T>) {
  const cols = columns.filter((c) => visibleColumns.has(c.key));
  return (
    <div className={cn("rounded-2xl border bg-card text-card-foreground", className)}>
      <Table>
        <TableHeader>
          <TableRow>
            {cols.map((c) => (
              <TableHead key={c.key} className={cn("text-[12px]", c.className)}>
                {c.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length > 0 ? (
            rows.map((row, index) => (
              <motion.tr
                key={rowKey(row)}
                custom={index}
                initial="hidden"
                animate="visible"
                variants={rowVariants}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                data-state={isSelected?.(row) ? "selected" : undefined}
                className={cn(
                  "border-b border-border text-[13px] transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted",
                  onRowClick && "cursor-pointer",
                )}
              >
                {cols.map((c) => (
                  <TableCell key={c.key} className={c.className}>
                    {c.render(row)}
                  </TableCell>
                ))}
              </motion.tr>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={cols.length || 1} className="h-24 text-center text-muted-foreground">
                {empty}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
