/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Navbar, NavTabType } from './components/Navbar';
import { MasterRosterTable } from './components/MasterRoster/MasterRosterTable';
import { ServiceEventModal } from './components/MasterRoster/ServiceEventModal';
import { ShareExportModal } from './components/MasterRoster/ShareExportModal';
import { PersonnelManager } from './components/Personnel/PersonnelManager';
import { ServiceAnalytics } from './components/Analytics/ServiceAnalytics';
import { MyScheduleView } from './components/MySchedule/MyScheduleView';
import { RosterArchiveView } from './components/Archive/RosterArchiveView';
import { AdminManager } from './components/Admin/AdminManager';
import { PasswordUnlockModal } from './components/Common/PasswordUnlockModal';
import { 
  INITIAL_PERSONNEL, 
  INITIAL_SERVICE_EVENTS, 
  ZONES, 
  DEFAULT_SKILL_CATEGORIES,
  DEFAULT_THEME,
  DEFAULT_COLUMN_TITLES,
  DEFAULT_SERVICE_TYPES,
  DEFAULT_MONTHLY_FOOTER_CONFIG,
  DEFAULT_CUSTOM_ROLE_NAMES
} from './data/initialData';
import { 
  AssignmentValue, 
  Personnel, 
  RosterTheme, 
  ColumnTitlesConfig,
  ServiceEvent, 
  SkillCategory, 
  ZoneOption, 
  ServiceTypeOption, 
  MonthlyDutyFooterConfig 
} from './types/roster';
import { detectAllConflicts, normalizeDate } from './utils/conflictDetector';

export default function App() {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<NavTabType>('roster');

  // Direct target person when navigating from ServiceAnalytics
  const [selectedPersonForSchedule, setSelectedPersonForSchedule] = useState<string | null>(null);

  // Color Mode: DEFAULT LIGHT MODE
  const [colorMode, setColorMode] = useState<'light' | 'dark'>(() => {
    try {
      const saved = localStorage.getItem('church_roster_color_mode_v5');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch (e) {
      console.error(e);
    }
    return 'light'; // DEFAULT BRIGHT LIGHT MODE
  });

  // Sync Color Mode to HTML root class
  useEffect(() => {
    try {
      if (colorMode === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
      }
      localStorage.setItem('church_roster_color_mode_v5', colorMode);
    } catch (e) {
      console.error(e);
    }
  }, [colorMode]);

  const toggleColorMode = () => {
    setColorMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Security & Admin Passcode State
  const [adminPasscode, setAdminPasscode] = useState<string>(() => {
    try {
      return localStorage.getItem('kg112_admin_passcode') || '1128';
    } catch (e) {
      return '1128';
    }
  });

  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState<boolean>(false);
  const [passwordActionTitle, setPasswordActionTitle] = useState<string>('管理员权限解锁');
  const [pendingAuthCallback, setPendingAuthCallback] = useState<(() => void) | null>(null);

  const requireAuth = (action: () => void, title: string = '解锁管理权限') => {
    if (isUnlocked) {
      action();
    } else {
      setPendingAuthCallback(() => action);
      setPasswordActionTitle(title);
      setIsPasswordModalOpen(true);
    }
  };

  const handlePasswordSuccess = () => {
    setIsUnlocked(true);
    setIsPasswordModalOpen(false);
    if (pendingAuthCallback) {
      pendingAuthCallback();
      setPendingAuthCallback(null);
    }
  };

  const handleLockAgain = () => {
    setIsUnlocked(false);
    if (activeTab === 'admin') {
      setActiveTab('roster');
    }
  };

  const handleUpdateAdminPasscode = (newPass: string) => {
    setAdminPasscode(newPass);
    try {
      localStorage.setItem('kg112_admin_passcode', newPass);
    } catch (e) {
      console.error(e);
    }
  };

  // Theme State (5 presets + customizable)
  const [theme, setTheme] = useState<RosterTheme>(() => {
    try {
      const saved = localStorage.getItem('church_roster_theme_v5');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load theme from localStorage', e);
    }
    return DEFAULT_THEME;
  });

  // Column Titles Config State
  const [columnTitles, setColumnTitles] = useState<ColumnTitlesConfig>(() => {
    try {
      const saved = localStorage.getItem('church_roster_column_titles_v6');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load columnTitles from localStorage', e);
    }
    return DEFAULT_COLUMN_TITLES;
  });

  const handleUpdateColumnTitles = (newTitles: ColumnTitlesConfig) => {
    setColumnTitles(newTitles);
    try {
      localStorage.setItem('church_roster_column_titles_v6', JSON.stringify(newTitles));
    } catch (e) {
      console.error(e);
    }
  };

  // Custom Role Names Mapping
  const [customRoleNames, setCustomRoleNames] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('church_custom_role_names_v5');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('Failed to load customRoleNames from localStorage', e);
    }
    return DEFAULT_CUSTOM_ROLE_NAMES;
  });

  // Dynamic Service Types State
  const [serviceTypes, setServiceTypes] = useState<ServiceTypeOption[]>(() => {
    try {
      const saved = localStorage.getItem('church_roster_service_types_v5');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Failed to load serviceTypes from localStorage', e);
    }
    return DEFAULT_SERVICE_TYPES;
  });

  // Monthly Duty Footer Configs State
  const [monthlyDutyConfigs, setMonthlyDutyConfigs] = useState<Record<string, MonthlyDutyFooterConfig>>(() => {
    try {
      const saved = localStorage.getItem('church_roster_monthly_duty_v5');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (typeof parsed === 'object' && parsed !== null) return parsed;
      }
    } catch (e) {
      console.error('Failed to load monthlyDutyConfigs from localStorage', e);
    }
    return {
      '2026-08': DEFAULT_MONTHLY_FOOTER_CONFIG,
    };
  });

  // Global Duty Legends (开门负责人 & 音乐总监 图例说明)
  const [globalDutyLegends, setGlobalDutyLegends] = useState<{
    doorKeeperLegend: string;
    musicDirectorLegend: string;
  }>(() => {
    try {
      const saved = localStorage.getItem('church_roster_duty_legends_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.doorKeeperLegend || parsed.musicDirectorLegend) return parsed;
      }
    } catch (e) {
      console.error('Failed to load duty legends from localStorage', e);
    }
    return {
      doorKeeperLegend: '负责星期三和星期日开门',
      musicDirectorLegend: '音乐总监 (MD)：负责主日及聚会敬拜乐团统筹与音律指导',
    };
  });

  const handleUpdateMonthlyDutyConfig = (monthKey: string, newConfig: MonthlyDutyFooterConfig) => {
    setMonthlyDutyConfigs((prev) => {
      const next = {
        ...prev,
        [monthKey]: newConfig,
      };
      try {
        localStorage.setItem('church_roster_monthly_duty_v5', JSON.stringify(next));
      } catch (e) {
        console.error(e);
      }
      return next;
    });
  };

  const handleUpdateGlobalDutyLegends = (doorKeeper: string, musicDirector: string) => {
    const updatedLegends = {
      doorKeeperLegend: doorKeeper.trim(),
      musicDirectorLegend: musicDirector.trim(),
    };
    setGlobalDutyLegends(updatedLegends);
    try {
      localStorage.setItem('church_roster_duty_legends_v1', JSON.stringify(updatedLegends));
    } catch (e) {
      console.error(e);
    }

    // Automatically synchronize across all active monthly duty configs
    setMonthlyDutyConfigs((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((key) => {
        next[key] = {
          ...next[key],
          doorKeeperLegend: updatedLegends.doorKeeperLegend,
          musicDirectorLegend: updatedLegends.musicDirectorLegend,
        };
      });
      try {
        localStorage.setItem('church_roster_monthly_duty_v5', JSON.stringify(next));
      } catch (e) {
        console.error(e);
      }
      return next;
    });
  };

  // Core Data States
  const [events, setEvents] = useState<ServiceEvent[]>(() => {
    try {
      const saved = localStorage.getItem('church_roster_events_v7');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const uniqueMap = new Map<string, ServiceEvent>();
          parsed.forEach((e: any, index: number) => {
            if (e) {
              const safeId = e.id || `evt_${Date.now()}_${index}`;
              uniqueMap.set(safeId, {
                ...e,
                id: safeId,
                assignments: e.assignments || {},
              });
            }
          });
          return Array.from(uniqueMap.values());
        }
      }
    } catch (e) {
      console.error('Failed to load events from localStorage', e);
    }
    return INITIAL_SERVICE_EVENTS;
  });

  const [personnelList, setPersonnelList] = useState<Personnel[]>(() => {
    try {
      const saved = localStorage.getItem('church_roster_personnel_v7');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((p: any) => ({
            ...p,
            skills: Array.isArray(p.skills) ? p.skills : [],
            unavailabilities: Array.isArray(p.unavailabilities) ? p.unavailabilities : [],
            active: p.active ?? true,
          }));
        }
      }
    } catch (e) {
      console.error('Failed to load personnel from localStorage', e);
    }
    return INITIAL_PERSONNEL;
  });

  const [zones, setZones] = useState<ZoneOption[]>(() => {
    try {
      const saved = localStorage.getItem('church_roster_zones_v7');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Failed to load zones from localStorage', e);
    }
    return ZONES;
  });

  const [skillCategories, setSkillCategories] = useState<SkillCategory[]>(() => {
    try {
      const saved = localStorage.getItem('church_roster_skill_categories_v7');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error('Failed to load skillCategories from localStorage', e);
    }
    return DEFAULT_SKILL_CATEGORIES;
  });

  // Modals & Drawers States
  const [isServiceEventModalOpen, setIsServiceEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<ServiceEvent | null>(null);

  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [shareTargetEvent, setShareTargetEvent] = useState<ServiceEvent | null>(null);

  // Focus specific cell
  const [focusedEventId, setFocusedEventId] = useState<string | undefined>(undefined);
  const [focusedRoleId, setFocusedRoleId] = useState<string | undefined>(undefined);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('church_roster_events_v7', JSON.stringify(events));
      localStorage.setItem('church_roster_personnel_v7', JSON.stringify(personnelList));
      localStorage.setItem('church_roster_zones_v7', JSON.stringify(zones));
      localStorage.setItem('church_roster_skill_categories_v7', JSON.stringify(skillCategories));
      localStorage.setItem('church_roster_theme_v7', JSON.stringify(theme));
      localStorage.setItem('church_roster_column_titles_v7', JSON.stringify(columnTitles));
      localStorage.setItem('church_custom_role_names_v7', JSON.stringify(customRoleNames));
      localStorage.setItem('church_roster_service_types_v7', JSON.stringify(serviceTypes));
      localStorage.setItem('church_roster_monthly_duty_v7', JSON.stringify(monthlyDutyConfigs));
    } catch (e) {
      console.error('Failed to persist to localStorage', e);
    }
  }, [events, personnelList, zones, skillCategories, theme, columnTitles, customRoleNames, serviceTypes, monthlyDutyConfigs]);

  // Real-time conflict calculation for cells
  const { conflictMap } = useMemo(() => {
    return detectAllConflicts(events, personnelList);
  }, [events, personnelList]);

  // Handlers for assignments
  const handleUpdateAssignment = (eventId: string, roleId: string, value: AssignmentValue | null) => {
    requireAuth(() => {
      setEvents((prev) =>
        prev.map((evt) => {
          if (evt.id === eventId) {
            const nextAssignments = { ...evt.assignments };
            if (value) {
              nextAssignments[roleId] = value;
            } else {
              delete nextAssignments[roleId];
            }
            return {
              ...evt,
              assignments: nextAssignments,
            };
          }
          return evt;
        })
      );
    }, '修改排班同工分配');
  };

  // Handlers for events
  const handleSaveEvent = (savedEvent: ServiceEvent) => {
    requireAuth(() => {
      setEvents((prev) => {
        const index = prev.findIndex((e) => e.id === savedEvent.id);
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = savedEvent;
          return updated;
        }
        return [...prev, savedEvent];
      });
      setIsServiceEventModalOpen(false);
      setEditingEvent(null);
    }, '保存聚会日程');
  };

  const handleDeleteEvent = (eventId: string) => {
    requireAuth(() => {
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      setIsServiceEventModalOpen(false);
      setEditingEvent(null);
    }, '删除聚会日程');
  };

  const handleDuplicateEvent = (event: ServiceEvent) => {
    requireAuth(() => {
      const nextDate = new Date(event.date);
      nextDate.setDate(nextDate.getDate() + 7);
      const newDateStr = nextDate.toISOString().split('T')[0];

      const newEvent: ServiceEvent = {
        ...event,
        id: `evt_${Date.now()}`,
        date: newDateStr,
        title: `${event.title || event.eventType} (复制)`,
      };

      setEvents((prev) => [...prev, newEvent]);
    }, '复制聚会日程');
  };

  const handleBatchAddEvents = (newEvents: ServiceEvent[], overwrite: boolean = false) => {
    requireAuth(() => {
      setEvents((prev) => {
        if (overwrite) {
          const targetDates = new Set(newEvents.map((e) => e.date));
          const filtered = prev.filter((e) => !targetDates.has(e.date));
          const uniqueMap = new Map<string, ServiceEvent>();
          filtered.forEach((e) => uniqueMap.set(e.id, e));
          newEvents.forEach((e) => uniqueMap.set(e.id, e));
          return Array.from(uniqueMap.values());
        }

        // When appending without overwrite, check for ID conflicts and give fresh unique IDs
        const existingIds = new Set(prev.map((e) => e.id));
        const safeNewEvents = newEvents.map((e, idx) => {
          if (existingIds.has(e.id)) {
            return {
              ...e,
              id: `${e.id}_${Date.now()}_${idx}`,
            };
          }
          return e;
        });

        const uniqueMap = new Map<string, ServiceEvent>();
        prev.forEach((e) => uniqueMap.set(e.id, e));
        safeNewEvents.forEach((e) => uniqueMap.set(e.id, e));
        return Array.from(uniqueMap.values());
      });
    }, '批量生成整月排班日程');
  };

  const handleAddNewEvent = () => {
    requireAuth(() => {
      setEditingEvent(null);
      setIsServiceEventModalOpen(true);
    }, '新建聚会日程');
  };

  // Handlers for personnel
  const handleSavePersonnel = (person: Personnel) => {
    setPersonnelList((prev) => {
      const index = prev.findIndex((p) => p.id === person.id);
      if (index >= 0) {
        const updated = [...prev];
        updated[index] = person;
        return updated;
      }
      return [...prev, person];
    });
  };

  const handleBatchAddPersonnel = (newList: Personnel[]) => {
    setPersonnelList(newList);
  };

  const handleDeletePersonnel = (personnelId: string) => {
    requireAuth(() => {
      setPersonnelList((prev) => prev.filter((p) => p.id !== personnelId));
    }, '删除同工档案');
  };

  // Navigate to Personal Schedule from Analytics or Personnel List
  const handleNavigateToPersonSchedule = (personId: string) => {
    setSelectedPersonForSchedule(personId);
    setActiveTab('my_schedule');
  };

  const [editingPersonIdForManager, setEditingPersonIdForManager] = useState<string | null>(null);

  const handleEditPersonnelFromSchedule = (person: Personnel) => {
    requireAuth(() => {
      setEditingPersonIdForManager(person.id);
      setActiveTab('personnel');
    }, `编辑服侍人员【${person.name}】资料`);
  };

  // Global Rename Zone handler
  const handleRenameZone = (oldName: string, newName: string) => {
    // 1. Update personnel zones
    setPersonnelList((prev) =>
      prev.map((p) => (p.zone === oldName ? { ...p, zone: newName } : p))
    );
    // 2. Update events assignments if any zone is assigned
    setEvents((prev) =>
      prev.map((evt) => {
        let changed = false;
        const newAssignments = { ...evt.assignments };
        Object.entries(newAssignments).forEach(([roleId, rawVal]) => {
          const val = rawVal as AssignmentValue | null;
          if (val && val.type === 'zone' && val.name === oldName) {
            newAssignments[roleId] = { ...val, id: newName, name: newName };
            changed = true;
          }
        });
        return changed ? { ...evt, assignments: newAssignments } : evt;
      })
    );
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased transition-colors duration-150">
      {/* Top Fixed Header Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        colorMode={colorMode}
        onToggleColorMode={toggleColorMode}
        isUnlocked={isUnlocked}
        onToggleLock={() => {
          if (isUnlocked) {
            handleLockAgain();
          } else {
            requireAuth(() => {}, '解锁系统管理员管理权限');
          }
        }}
        onAddEvent={() => {
          requireAuth(() => {
            setEditingEvent(null);
            setIsServiceEventModalOpen(true);
          }, '新建聚会日程');
        }}
        onOpenShareModal={() => {
          setShareTargetEvent(null);
          setIsShareModalOpen(true);
        }}
      />

      {/* Main Content Workspace */}
      <main className="flex-1 w-full max-w-[1920px] mx-auto px-2 sm:px-4 lg:px-6 py-4 space-y-4">
        
        {/* Module A: Master Roster Table */}
        {activeTab === 'roster' && (
          <MasterRosterTable
            events={events}
            personnelList={personnelList}
            zones={zones}
            conflictMap={conflictMap}
            theme={theme}
            columnTitles={columnTitles}
            customRoleNames={customRoleNames}
            serviceTypes={serviceTypes}
            colorMode={colorMode}
            monthlyDutyConfigs={monthlyDutyConfigs}
            onUpdateMonthlyDutyConfig={handleUpdateMonthlyDutyConfig}
            onUpdateAssignment={handleUpdateAssignment}
            onEditEvent={(evt) => {
              requireAuth(() => {
                setEditingEvent(evt);
                setIsServiceEventModalOpen(true);
              }, '编辑聚会日程');
            }}
            onDeleteEvent={(eventId) => {
              requireAuth(() => {
                handleDeleteEvent(eventId);
              }, '删除聚会日程');
            }}
            onDuplicateEvent={handleDuplicateEvent}
            onOpenShareModal={(evt) => {
              setShareTargetEvent(evt || null);
              setIsShareModalOpen(true);
            }}
            onBatchAddEvents={handleBatchAddEvents}
            onNavigateToArchive={() => setActiveTab('archive')}
            onAddEvent={handleAddNewEvent}
            focusedEventId={focusedEventId}
            focusedRoleId={focusedRoleId}
            isUnlocked={isUnlocked}
            onRequireAuth={requireAuth}
          />
        )}

        {/* Module C: Personnel Management */}
        {activeTab === 'personnel' && (
          <PersonnelManager
            personnelList={personnelList}
            events={events}
            zones={zones}
            skillCategories={skillCategories}
            customRoleNames={customRoleNames}
            isUnlocked={isUnlocked}
            onRequireAuth={requireAuth}
            onSavePersonnel={handleSavePersonnel}
            onDeletePersonnel={handleDeletePersonnel}
            onNavigateToPersonSchedule={handleNavigateToPersonSchedule}
            initialEditingPersonId={editingPersonIdForManager}
            onClearInitialEditingPersonId={() => setEditingPersonIdForManager(null)}
          />
        )}

        {/* Module D: Service Analytics & Statistics */}
        {activeTab === 'analytics' && (
          <ServiceAnalytics
            events={events}
            personnelList={personnelList}
            serviceTypes={serviceTypes}
            isUnlocked={isUnlocked}
            onNavigateToPersonSchedule={handleNavigateToPersonSchedule}
          />
        )}

        {/* Module E: Personal Schedule View */}
        {activeTab === 'my_schedule' && (
          <MyScheduleView
            personnelList={personnelList}
            events={events}
            initialSelectedPersonId={selectedPersonForSchedule}
            onSavePersonnel={handleSavePersonnel}
            isUnlocked={isUnlocked}
            onEditPersonnel={handleEditPersonnelFromSchedule}
          />
        )}

        {/* Module F: Archive & Full Historical Records View */}
        {activeTab === 'archive' && (
          <RosterArchiveView
            events={events}
            personnelList={personnelList}
            zones={zones}
            serviceTypes={serviceTypes}
            isUnlocked={isUnlocked}
            onSelectEventToEdit={(evt) => {
              requireAuth(() => {
                setEditingEvent(evt);
                setIsServiceEventModalOpen(true);
              }, '编辑聚会日程');
            }}
            onNavigateToRosterMonth={(month) => {
              setActiveTab('roster');
            }}
            onOpenShareModal={(evt) => {
              setShareTargetEvent(evt || null);
              setIsShareModalOpen(true);
            }}
          />
        )}

        {/* Module G: Admin & Roster Configuration */}
        {activeTab === 'admin' && (
          <AdminManager
            zones={zones}
            onUpdateZones={setZones}
            onRenameZone={handleRenameZone}
            skillCategories={skillCategories}
            onUpdateSkillCategories={setSkillCategories}
            personnelList={personnelList}
            onUpdatePersonnelList={setPersonnelList}
            events={events}
            onUpdateEvents={setEvents}
            theme={theme}
            onUpdateTheme={setTheme}
            columnTitles={columnTitles}
            onUpdateColumnTitles={handleUpdateColumnTitles}
            customRoleNames={customRoleNames}
            onUpdateCustomRoleNames={setCustomRoleNames}
            serviceTypes={serviceTypes}
            onUpdateServiceTypes={setServiceTypes}
            monthlyDutyConfigs={monthlyDutyConfigs}
            onUpdateMonthlyDutyConfig={handleUpdateMonthlyDutyConfig}
            defaultDutyLegends={globalDutyLegends}
            onUpdateGlobalDutyLegends={handleUpdateGlobalDutyLegends}
            colorMode={colorMode}
            onToggleColorMode={setColorMode}
            isUnlocked={isUnlocked}
            onRequireAuth={requireAuth}
            adminPasscode={adminPasscode}
            onUpdateAdminPasscode={handleUpdateAdminPasscode}
            onLock={handleLockAgain}
          />
        )}

      </main>

      {/* Global Modals */}
      
      {/* Service Event Modal (Add / Edit) */}
      <ServiceEventModal
        isOpen={isServiceEventModalOpen}
        onClose={() => {
          setIsServiceEventModalOpen(false);
          setEditingEvent(null);
        }}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
        initialEvent={editingEvent}
        serviceTypes={serviceTypes}
      />

      {/* Share / Export Modal */}
      <ShareExportModal
        isOpen={isShareModalOpen}
        onClose={() => {
          setIsShareModalOpen(false);
          setShareTargetEvent(null);
        }}
        events={events}
        initialSelectedEvent={shareTargetEvent}
        theme={theme}
        columnTitles={columnTitles}
        monthlyDutyConfigs={monthlyDutyConfigs}
        onUpdateMonthlyDutyConfig={handleUpdateMonthlyDutyConfig}
        globalDutyLegends={globalDutyLegends}
        personnelList={personnelList}
      />

      {/* Password Unlock Modal */}
      <PasswordUnlockModal
        isOpen={isPasswordModalOpen}
        onClose={() => {
          setIsPasswordModalOpen(false);
          setPendingAuthCallback(null);
        }}
        adminPasscode={adminPasscode}
        onSuccess={handlePasswordSuccess}
        title={passwordActionTitle}
      />

      {/* Clean Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-3.5 text-center text-xs text-slate-500 dark:text-slate-400">
        <p>主日事奉 · 主内同心合一事奉</p>
      </footer>
    </div>
  );
}
