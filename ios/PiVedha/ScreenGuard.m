#import <React/RCTBridgeModule.h>
#import <React/RCTInvalidating.h>
#import <React/RCTUtils.h>
#import <UIKit/UIKit.h>

/**
 * Covers the whole app in white while the screen is being recorded or mirrored.
 * Called from src/protect.ts. iOS has no official way to block screenshots.
 */
@interface ScreenGuard : NSObject <RCTBridgeModule, RCTInvalidating>
@end

@implementation ScreenGuard {
  BOOL _on;
  UIWindow *_cover;
}

RCT_EXPORT_MODULE(ScreenGuard)

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (dispatch_queue_t)methodQueue
{
  return dispatch_get_main_queue();
}

RCT_EXPORT_METHOD(set:(BOOL)on)
{
  if (on != _on) {
    _on = on;
    NSNotificationCenter *center = NSNotificationCenter.defaultCenter;
    if (on) {
      [center addObserver:self selector:@selector(update) name:UIScreenCapturedDidChangeNotification object:nil];
      // recording may have started or stopped while the app was in the background
      [center addObserver:self selector:@selector(update) name:UIApplicationDidBecomeActiveNotification object:nil];
    } else {
      [center removeObserver:self];
    }
  }
  [self update];
}

- (void)update
{
  UIWindowScene *scene = _cover.windowScene ?: RCTKeyWindow().windowScene;
  if (!_on || !scene.screen.isCaptured) {
    _cover.hidden = YES;
    _cover = nil;
    return;
  }
  if (_cover) {
    return;
  }

  UILabel *label = [UILabel new];
  label.text = @"Screen recording is on.\nStop it to continue.";
  label.numberOfLines = 0;
  label.textAlignment = NSTextAlignmentCenter;
  label.textColor = UIColor.darkGrayColor;
  label.font = [UIFont preferredFontForTextStyle:UIFontTextStyleBody];
  label.translatesAutoresizingMaskIntoConstraints = NO;

  UIViewController *page = [UIViewController new];
  page.view.backgroundColor = UIColor.whiteColor;
  [page.view addSubview:label];
  [NSLayoutConstraint activateConstraints:@[
    [label.centerYAnchor constraintEqualToAnchor:page.view.centerYAnchor],
    [label.leadingAnchor constraintEqualToAnchor:page.view.leadingAnchor constant:24],
    [label.trailingAnchor constraintEqualToAnchor:page.view.trailingAnchor constant:-24],
  ]];

  // its own window, so popups are covered too
  _cover = [[UIWindow alloc] initWithWindowScene:scene];
  _cover.windowLevel = UIWindowLevelAlert + 1;
  _cover.rootViewController = page;
  _cover.hidden = NO;
}

/** The app's JavaScript was reloaded. */
- (void)invalidate
{
  dispatch_async(dispatch_get_main_queue(), ^{
    [self set:NO];
  });
}

@end
