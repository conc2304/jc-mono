import React from 'react';
import {
  AppBar,
  Toolbar,
  Container,
  Typography,
  alpha,
  useTheme,
  IconButton,
  Box,
  FormControl,
  Select,
  MenuItem,
} from '@mui/material';
import { ChevronLeft, ChevronRight } from 'lucide-react';

import { NavigationContext } from '@jc/file-system';

interface DesktopNavigationProps {
  title: string;
}

export const DesktopNavigation: React.FC<
  DesktopNavigationProps & NavigationContext
> = ({ onNext, onPrevious, onSelectItem, navigationInfo, title }) => {
  const theme = useTheme();
  const showNavigation = onNext || onPrevious || onSelectItem;

  return (
    <AppBar
      position="sticky"
      className="desktop-layout project-navigator"
      sx={{
        backgroundColor: alpha(theme.palette.secondary.main, 0.7),
        backdropFilter: 'blur(10px)',
        borderBottom: `1px solid ${theme.palette.getInvertedMode('secondary')}`,
      }}
    >
      <Container maxWidth="xl">
        <Toolbar
          sx={{ justifyContent: 'space-between', alignContent: 'center' }}
        >
          {showNavigation && (
            <IconButton
              onClick={onPrevious}
              disabled={!onPrevious}
              aria-label="Previous project"
              data-window-focus-key="project-nav-prev"
              sx={{
                color: onPrevious ? 'primary.main' : 'text.disabled',
                '&:hover': {
                  background: onPrevious ? 'action.hover' : 'transparent',
                },
              }}
            >
              <ChevronLeft />
              <Typography variant="h6" sx={{ ml: 1 }}>
                Previous
              </Typography>
            </IconButton>
          )}

          <Box sx={{ textAlign: 'center', flex: 1 }}>
            {showNavigation && navigationInfo ? (
              <Box
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  py: 1,
                }}
              >
                <FormControl
                  sx={{ minWidth: 300 }}
                  data-window-focus-key="project-nav-picker"
                >
                  <Select
                    value={
                      navigationInfo.items[navigationInfo.currentIndex]?.id ||
                      ''
                    }
                    onChange={(event) => {
                      const selectedId = event.target.value as string;
                      if (onSelectItem && selectedId) {
                        onSelectItem(selectedId);
                      }
                    }}
                    variant="standard"
                    disableUnderline
                    inputProps={{
                      'aria-label': 'Select project',
                    }}
                    MenuProps={{
                      PaperProps: {
                        sx: {
                          backgroundColor: alpha(
                            theme.palette.background.paper,
                            0.7
                          ),
                          backdropFilter: 'blur(4px)',
                          WebkitBackdropFilter: 'blur(4px)',
                          border: `1px solid ${theme.palette.divider}`,
                        },
                      },
                      MenuListProps: {
                        sx: {
                          py: 0.5,
                          '& .MuiMenuItem-root': {
                            outline: 'none',
                            '&.Mui-focusVisible, &:focus-visible': {
                              backgroundColor: alpha(
                                theme.palette.primary.main,
                                0.2
                              ),
                              outline: `2px solid ${theme.palette.common.white}`,
                              outlineOffset: '-2px',
                              boxShadow: `inset 0 0 0 4px ${theme.palette.primary.main}`,
                            },
                          },
                        },
                      },
                    }}
                    renderValue={(value) => {
                      const selectedItem = navigationInfo.items.find(
                        (item) => item.id === value
                      );
                      return (
                        <Typography
                          variant="h4"
                          component="h1"
                          sx={{
                            fontWeight: 'bold',
                            textAlign: 'center',
                            cursor: 'pointer',
                          }}
                        >
                          {selectedItem?.name || title}
                        </Typography>
                      );
                    }}
                    sx={{
                      borderRadius: 0.5,
                      outline: 'none',
                      '& .MuiSelect-select': {
                        padding: 0,
                        border: 'none',
                        outline: 'none',
                      },
                      '& .MuiSelect-icon': {
                        right: -8,
                        top: 'calc(50% - 12px)',
                      },
                      // Closed trigger focus (keyboard / programmatic)
                      '&.Mui-focused, &:focus-within': {
                        outline: 'none',
                      },
                      '&:focus-within': {
                        outline: `3px solid ${theme.palette.common.white}`,
                        outlineOffset: '3px',
                        boxShadow: `0 0 0 6px ${theme.palette.primary.main}`,
                      },
                      '& .MuiSelect-select:focus': {
                        backgroundColor: 'transparent',
                      },
                    }}
                  >
                    {navigationInfo.items.map((item, index) => (
                      <MenuItem key={item.id} value={item.id}>
                        <Box
                          sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                        >
                          <Typography variant="body2" sx={{ fontWeight: 500 }}>
                            {index + 1}.
                          </Typography>
                          <Typography variant="body2">{item.name}</Typography>
                        </Box>
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Typography
                  variant="caption"
                  color="text.primary"
                  component="div"
                  role="status"
                  sx={{ mt: 0.5 }}
                >
                  Project {navigationInfo.currentIndex + 1} of{' '}
                  {navigationInfo.totalItems}
                </Typography>
              </Box>
            ) : (
              <Typography
                variant="h4"
                component="h1"
                sx={{ fontWeight: 'bold' }}
              >
                {title}
              </Typography>
            )}
          </Box>

          {showNavigation && (
            <IconButton
              onClick={onNext}
              disabled={!onNext}
              aria-label="Next project"
              data-window-focus-key="project-nav-next"
              sx={{
                color: onNext ? 'primary.main' : 'text.disabled',
                '&:hover': {
                  background: onNext ? 'action.hover' : 'transparent',
                },
              }}
            >
              <Typography variant="h6" sx={{ mr: 1 }}>
                Next
              </Typography>
              <ChevronRight />
            </IconButton>
          )}
        </Toolbar>
      </Container>
    </AppBar>
  );
};
