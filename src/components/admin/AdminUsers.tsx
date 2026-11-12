import React, { useState } from 'react';
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  CheckCircle2,
  Clock,
  Eye
} from 'lucide-react';
import { AdminUsersListResponse } from '../../services/adminService';
import { formatAdminDuration } from './AdminOverview';
import { AdminUserDetailModal } from './AdminUserDetailModal';
import { cn } from '@/src/lib/utils';
import { Card, CardContent } from '@/src/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/src/components/ui/table';
import { Input } from '@/src/components/ui/input';
import { Badge } from '@/src/components/ui/badge';
import { Button } from '@/src/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/src/components/ui/select';
import { Separator } from '@/src/components/ui/separator';

interface AdminUsersProps {
  data: AdminUsersListResponse | null;
  isLoading: boolean;
  error: string | null;
  search: string;
  filter: string;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  page: number;
  onChangeSearch: (s: string) => void;
  onChangeFilter: (f: string) => void;
  onChangeSort: (col: string) => void;
  onChangePage: (p: number) => void;
  onRefresh: () => void;
}

export const AdminUsers: React.FC<AdminUsersProps> = ({
  data,
  isLoading,
  error,
  search,
  filter,
  sortBy,
  sortDir,
  page,
  onChangeSearch,
  onChangeFilter,
  onChangeSort,
  onChangePage,
  onRefresh
}) => {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const totalCount = data?.totalCount ?? 0;
  const pageSize = data?.pageSize ?? 15;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  return (
    <div className="flex flex-col gap-4">
      {/* Search & Filter Controls */}
      <Card className="glass-card border border-border rounded-2xl py-3.5">
        <CardContent className="px-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                type="search"
                placeholder="Search name or email..."
                aria-label="Search users"
                value={search}
                onChange={(e) => onChangeSearch(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <Select value={filter} onValueChange={onChangeFilter}>
              <SelectTrigger aria-label="Filter users" className="w-48 h-9 text-xs font-semibold">
                <SelectValue placeholder="All Users" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="active_7d">Active in Last 7 Days</SelectItem>
                  <SelectItem value="has_sessions">Has Practice Sessions</SelectItem>
                  <SelectItem value="no_sessions">No Practice Sessions Yet</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Select value={sortBy} onValueChange={onChangeSort}>
              <SelectTrigger aria-label="Sort users by" className="w-48 h-9 text-xs font-semibold">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="created_at">Sort: Join Date</SelectItem>
                  <SelectItem value="last_sign_in_at">Sort: Last Sign-In</SelectItem>
                  <SelectItem value="total_sessions">Sort: Sessions</SelectItem>
                  <SelectItem value="best_wpm">Sort: Best WPM</SelectItem>
                  <SelectItem value="avg_accuracy">Sort: Accuracy</SelectItem>
                  <SelectItem value="total_practice_seconds">Sort: Practice Time</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={() => onChangeSort(sortBy)}
              title="Toggle sort direction"
              className="h-9 text-xs font-bold text-foreground"
            >
              <ArrowUpDown data-icon="inline-start" className="kc-accent-text" />
              {sortDir === 'desc' ? 'Desc' : 'Asc'}
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={onRefresh}
            disabled={isLoading}
            className="h-9 text-xs font-bold text-foreground"
          >
            <RefreshCw
              data-icon="inline-start"
              className={cn('kc-accent-text', isLoading && 'animate-spin')}
            />
            Refresh
          </Button>
        </CardContent>
      </Card>

      {error && (
        <div
          role="alert"
          className="p-4 rounded-2xl border border-destructive/40 bg-destructive/10 text-destructive text-xs font-semibold"
        >
          {error}
        </div>
      )}

      {/* Users Table */}
      <Card className="glass-card border border-border rounded-3xl py-0 gap-0 overflow-hidden">
        <Table className="text-xs">
          <TableHeader className="bg-muted/55">
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="py-3 px-4 text-muted-foreground font-bold">User</TableHead>
              <TableHead className="py-3 px-3 text-muted-foreground font-bold">
                Registered
              </TableHead>
              <TableHead className="py-3 px-3 text-muted-foreground font-bold">
                Last Sign-In
              </TableHead>
              <TableHead className="py-3 px-3 text-center text-muted-foreground font-bold">
                Sessions
              </TableHead>
              <TableHead className="py-3 px-3 text-center text-muted-foreground font-bold">
                Practice Time
              </TableHead>
              <TableHead className="py-3 px-3 text-center text-muted-foreground font-bold">
                Levels
              </TableHead>
              <TableHead className="py-3 px-3 text-center text-muted-foreground font-bold">
                Best WPM
              </TableHead>
              <TableHead className="py-3 px-3 text-center text-muted-foreground font-bold">
                Accuracy
              </TableHead>
              <TableHead className="py-3 px-4 text-right text-muted-foreground font-bold">
                Details
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && !data ? (
              <TableRow>
                <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                  Loading registered users...
                </TableCell>
              </TableRow>
            ) : !data || data.users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-10 text-center text-xs text-muted-foreground">
                  No registered users match your current search/filter.
                </TableCell>
              </TableRow>
            ) : (
              data.users.map((u) => (
                <TableRow key={u.id} className="border-border">
                  <TableCell className="py-3 px-4">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-foreground">{u.displayName}</span>
                      {u.role === 'admin' && (
                        <Badge variant="secondary" className="text-[10px] font-bold">
                          Admin
                        </Badge>
                      )}
                      {u.emailConfirmedAt ? (
                        <CheckCircle2
                          className="size-3.5 kc-text-success shrink-0"
                          aria-label="Email verified"
                        />
                      ) : (
                        <Clock
                          className="size-3.5 kc-text-xp shrink-0"
                          aria-label="Awaiting email verification"
                        />
                      )}
                    </div>
                    <div className="text-[11px] text-muted-foreground">{u.email}</div>
                  </TableCell>
                  <TableCell className="py-3 px-3 text-muted-foreground whitespace-nowrap tabular-nums">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="py-3 px-3 text-muted-foreground whitespace-nowrap tabular-nums">
                    {u.lastSignInAt ? new Date(u.lastSignInAt).toLocaleDateString() : 'Never'}
                  </TableCell>
                  <TableCell className="py-3 px-3 text-center font-bold text-foreground tabular-nums">
                    {u.totalSessions}
                  </TableCell>
                  <TableCell className="py-3 px-3 text-center text-muted-foreground tabular-nums">
                    {formatAdminDuration(u.totalPracticeSeconds)}
                  </TableCell>
                  <TableCell className="py-3 px-3 text-center font-semibold text-foreground tabular-nums">
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {u.completedLevelsCount}/110
                    </Badge>
                  </TableCell>
                  <TableCell className="py-3 px-3 text-center font-extrabold kc-accent-text tabular-nums">
                    {u.bestWpm}
                  </TableCell>
                  <TableCell className="py-3 px-3 text-center font-bold kc-text-success tabular-nums">
                    {u.avgAccuracy}%
                  </TableCell>
                  <TableCell className="py-3 px-4 text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => setSelectedUserId(u.id)}
                      className="font-bold text-foreground"
                    >
                      <Eye data-icon="inline-start" className="kc-accent-text" />
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <Separator />

        {/* Pagination Bar */}
        <div className="px-4 py-3 bg-muted/40 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Showing page <strong className="text-foreground">{page}</strong> of{' '}
            <strong className="text-foreground">{totalPages}</strong> ({totalCount} users total)
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={page <= 1 || isLoading}
              onClick={() => onChangePage(page - 1)}
              aria-label="Previous page"
              className="text-foreground"
            >
              <ChevronLeft />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={page >= totalPages || isLoading}
              onClick={() => onChangePage(page + 1)}
              aria-label="Next page"
              className="text-foreground"
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </Card>

      <AdminUserDetailModal userId={selectedUserId} onClose={() => setSelectedUserId(null)} />
    </div>
  );
};
