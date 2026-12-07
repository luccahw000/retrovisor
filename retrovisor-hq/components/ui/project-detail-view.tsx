"use client";

import * as React from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { FileText, PenTool, Calendar, Tag, Paperclip, Users, MoreHorizontal, ArrowRight, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

// Adaptado do "Project Detail Sheet" do 21st: textos em PT-BR, tons do HQ,
// anexos e tarefas clicáveis e um slot para conteúdo extra.

type Tone = "ok" | "warn" | "crit" | "accent" | "idle";

const TONE: Record<Tone, string> = {
  ok: "bg-ok-bg text-ok border-transparent",
  warn: "bg-warn-bg text-warn border-transparent",
  crit: "bg-crit-bg text-crit border-transparent",
  accent: "bg-accent-2 text-accent border-transparent",
  idle: "bg-idle-bg text-idle border-transparent",
};
const DOT: Record<Tone, string> = { ok: "bg-ok", warn: "bg-warn", crit: "bg-crit", accent: "bg-accent", idle: "bg-idle" };

type Assignee = {
  name: string;
  avatarUrl?: string;
  href?: string;
};

type ProjectTag = {
  label: string;
  variant: "default" | "secondary" | "destructive" | "outline";
  /** Cor da tag por categoria (design-system MASTER §2.2). */
  className?: string;
};

type Attachment = {
  name: string;
  size: string;
  type: "pdf" | "figma" | "doc";
  href?: string;
};

type SubTask = {
  id: string | number;
  task: string;
  category: string;
  status: { label: string; tone: Tone };
  dueDate: string;
  href?: string;
};

export type ProjectDetailViewProps = {
  breadcrumbs: { label: string; href: string }[];
  title: string;
  subtitle?: string;
  status: { label: string; tone: Tone };
  assigneesLabel?: string;
  assignees: Assignee[];
  dateLabel?: string;
  dateRange: { start: string; end?: string };
  tags: ProjectTag[];
  description: string;
  attachments: Attachment[];
  subTasks: SubTask[];
  tasksTitle?: string;
  emptyTasks?: string;
  closeHref?: string;
  className?: string;
  children?: React.ReactNode;
};

const StatusBadge = ({ status }: { status: SubTask["status"] }) => (
  <Badge variant="outline" className={cn("font-medium", TONE[status.tone])}>
    {status.label}
  </Badge>
);

const FileIcon = ({ type }: { type: Attachment["type"] }) => {
  if (type === "pdf") return <FileText className="h-6 w-6 text-crit" />;
  if (type === "figma") return <PenTool className="h-6 w-6 text-purple-500" />;
  if (type === "doc") return <FileText className="h-6 w-6 text-accent" />;
  return <Paperclip className="h-6 w-6 text-muted-foreground" />;
};

const initials = (name: string) =>
  name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemVariants: Variants = {
  hidden: { y: 16, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { type: "spring", stiffness: 120, damping: 18 } },
};

export function ProjectDetailView({
  breadcrumbs,
  title,
  subtitle,
  status,
  assigneesLabel = "Responsável",
  assignees,
  dateLabel = "Data",
  dateRange,
  tags,
  description,
  attachments,
  subTasks,
  tasksTitle = "Tarefas",
  emptyTasks = "Nenhuma tarefa.",
  closeHref,
  className,
  children,
}: ProjectDetailViewProps) {
  return (
    <Card className={cn("w-full overflow-hidden", className)}>
      {/* A key reinicia a animação ao trocar de item. */}
      <motion.div key={title} initial="hidden" animate="visible" variants={containerVariants}>
        <CardHeader className="border-b bg-muted/30 p-4">
          <motion.div variants={itemVariants} className="flex items-center justify-between gap-2">
            <nav className="min-w-0 truncate text-sm text-muted-foreground">
              {breadcrumbs.map((b, index) => (
                <React.Fragment key={index}>
                  <Link href={b.href} className="hover:text-foreground">
                    {b.label}
                  </Link>
                  {index < breadcrumbs.length - 1 && <span className="mx-2">/</span>}
                </React.Fragment>
              ))}
            </nav>
            {closeHref && (
              <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0 rounded-full" asChild>
                <Link href={closeHref} aria-label="Fechar">
                  <X className="h-4 w-4" />
                </Link>
              </Button>
            )}
          </motion.div>
        </CardHeader>

        <CardContent className="space-y-7 p-5 md:p-7">
          <motion.div variants={itemVariants}>
            <h2 className="text-2xl font-bold tracking-tight text-foreground md:text-[28px]">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
          </motion.div>

          <motion.div variants={itemVariants} className="grid grid-cols-1 gap-5 text-sm sm:grid-cols-2 2xl:grid-cols-3">
            <div className="flex items-start gap-3">
              <MoreHorizontal className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground">Status</p>
                <Badge variant="outline" className={cn("mt-1 font-semibold", TONE[status.tone])}>
                  <span className={cn("mr-2 h-2 w-2 rounded-full", DOT[status.tone], status.tone !== "idle" && "animate-pulse")} />
                  {status.label}
                </Badge>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-muted-foreground">{assigneesLabel}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  {assignees.map((a) => {
                    const body = (
                      <>
                        <Avatar className="h-6 w-6">
                          {a.avatarUrl && <AvatarImage src={a.avatarUrl} alt={a.name} />}
                          <AvatarFallback className="bg-accent-2 text-[9px] font-semibold text-accent">{initials(a.name)}</AvatarFallback>
                        </Avatar>
                        <span className="font-medium">{a.name}</span>
                      </>
                    );
                    return a.href ? (
                      <Link key={a.name} href={a.href} className="flex items-center gap-2 hover:text-primary">
                        {body}
                      </Link>
                    ) : (
                      <div key={a.name} className="flex items-center gap-2">
                        {body}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Calendar className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground">{dateLabel}</p>
                <p className="mt-1 flex items-center gap-2 font-medium">
                  {dateRange.start}
                  {dateRange.end && (
                    <>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" /> {dateRange.end}
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Tag className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground">Tags</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Badge key={tag.label} variant={tag.variant} className={tag.className}>
                      {tag.label}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3 sm:col-span-2">
              <FileText className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-muted-foreground">Descrição</p>
                <p className="mt-1 text-foreground/80">{description}</p>
              </div>
            </div>
          </motion.div>

          {children && <motion.div variants={itemVariants}>{children}</motion.div>}

          {attachments.length > 0 && (
            <motion.div variants={itemVariants} className="space-y-3">
              <h3 className="flex items-center gap-2 font-semibold">
                <Paperclip className="h-5 w-5 text-muted-foreground" />
                Anexos <Badge variant="secondary">{attachments.length}</Badge>
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {attachments.map((file) => {
                  const body = (
                    <>
                      <FileIcon type={file.type} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{file.name}</p>
                        <p className="text-xs text-muted-foreground">{file.size}</p>
                      </div>
                    </>
                  );
                  const cls = "flex items-center gap-3 rounded-xl border bg-muted/40 p-3";
                  return file.href ? (
                    <Link key={file.name} href={file.href} className={cn(cls, "transition-colors hover:border-primary")}>
                      {body}
                    </Link>
                  ) : (
                    <div key={file.name} className={cls}>
                      {body}
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          <motion.div variants={itemVariants} className="space-y-3">
            <h3 className="font-semibold">{tasksTitle}</h3>
            {subTasks.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[90px]">Nº</TableHead>
                    <TableHead>Tarefa</TableHead>
                    <TableHead className="hidden sm:table-cell">Tipo</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden text-right sm:table-cell">Data</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subTasks.map((task) => (
                    <motion.tr variants={itemVariants} key={task.id} className="border-b border-border transition-colors hover:bg-muted/50">
                      <TableCell className="font-mono text-xs uppercase text-muted-foreground">{task.id}</TableCell>
                      <TableCell className="font-medium">
                        {task.href ? (
                          <Link href={task.href} className="hover:text-primary">
                            {task.task}
                          </Link>
                        ) : (
                          task.task
                        )}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{task.category}</TableCell>
                      <TableCell>
                        <StatusBadge status={task.status} />
                      </TableCell>
                      <TableCell className="hidden text-right text-muted-foreground sm:table-cell">{task.dueDate}</TableCell>
                    </motion.tr>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground">{emptyTasks}</p>
            )}
          </motion.div>
        </CardContent>
      </motion.div>
    </Card>
  );
}
