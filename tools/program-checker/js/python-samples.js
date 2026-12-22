window.GENGO_PY_SAMPLES = {
 "py1": {
  "label": "はじめの一歩",
  "items": [
   {
    "name": "最初のあいさつを表示",
    "code": "print('星空図書室へようこそ')"
   },
   {
    "name": "応援メッセージを表示",
    "code": "print('リコさん、今日も一歩ずつ進もう')"
   },
   {
    "name": "引用符の閉じ忘れ（エラーを探す）",
    "code": "print('パン屋の看板が光っている)"
   },
   {
    "name": "3行で自己紹介",
    "code": "print('青葉ミオ')\nprint('陶芸が趣味です')\nprint('休日は川沿いを散歩します')"
   },
   {
    "name": "コメント付きの自己紹介",
    "code": "\"\"\"\n陶芸サークルの紹介カード\n担当：青葉ミオ\n\"\"\"\n\n# 趣味と活動日を表示する\nprint('青葉ミオは土曜日に陶芸を楽しみます')\nprint('得意な作品は小さな湯のみです')"
   }
  ]
 },
 "py2": {
  "label": "表示と計算",
  "items": [
   {
    "name": "数をそのまま表示",
    "code": "print(7)\nprint(42)"
   },
   {
    "name": "足し算と引き算",
    "code": "print(8 + 5)\nprint(19 - 6)"
   },
   {
    "name": "文字列同士をつなぐ",
    "code": "print('12' + '34')"
   },
   {
    "name": "文字列の連結と繰り返し",
    "code": "print('朝の' + '市場へ出かけよう')\nprint('焼きたて' + 'ほかほか' * 2 + 'のパン')"
   },
   {
    "name": "改行と引用符",
    "code": "print('受付は9時からです会場は2階です')\nprint('受付は9時からです\\n会場は2階です')\nprint('案内板には\\'入口\\'と\\\"出口\\\"があります')"
   },
   {
    "name": "三重引用符で複数行",
    "code": "print('''朝市のお知らせ\n開場は8時です\n雨天でも開催します''')"
   },
   {
    "name": "前後に改行が入る文字列",
    "code": "print('''\n朝市のお知らせ\n開場は8時です\n雨天でも開催します\n''')"
   },
   {
    "name": "stripで前後の改行を除く",
    "code": "print('''\n朝市のお知らせ\n開場は8時です\n雨天でも開催します\n'''.strip())"
   },
   {
    "name": "円の直径と円周",
    "code": "print('半径5cmの円の直径は')\nprint(5 * 2)\nprint('円周の長さはおよそ')\nprint(5 * 2 * 3.14)"
   }
  ]
 },
 "py3": {
  "label": "変数と入力",
  "items": [
   {
    "name": "変数に名前と年齢を入れる",
    "code": "visitor_name = 'ミオ'\nyears = 31\nprint(visitor_name)\nprint(years)"
   },
   {
    "name": "変数を使って円周を求める",
    "code": "print('半径4cmの円の直径は')\nwidth_cm = 4 * 2\nprint(width_cm)\nprint('円周の長さはおよそ')\nprint(width_cm * 3.14)"
   },
   {
    "name": "変数の値を入れ替える",
    "code": "cup_count = 2\nprint('午前中に飲んだお茶は')\nprint(cup_count)\ncup_count = 4\nprint('夕方までの合計は')\nprint(cup_count)"
   },
   {
    "name": "複数の変数へ同時代入",
    "code": "member_name, member_age = 'リオ', 27\nprint(member_name)\nprint(member_age)"
   },
   {
    "name": "代入し忘れると値が増えない（エラーを探す）",
    "code": "plant_height = 18\nprint('今週の苗の高さは')\nprint(plant_height)\nplant_height + 2\nprint('来週は')\nprint(plant_height)\nplant_height + 2\nprint('再来週は')\nprint(plant_height)"
   },
   {
    "name": "代入して値を増やす",
    "code": "seedling_height = 11\nprint('今週の苗の高さは')\nprint(seedling_height)\nseedling_height = seedling_height + 3\nprint('来週は')\nprint(seedling_height)\nseedling_height = seedling_height + 3\nprint('再来週は')\nprint(seedling_height)"
   },
   {
    "name": "複合代入演算子",
    "code": "ticket_count = 6\nticket_count += 2\ntotal_fee = 1800\ntotal_fee *= 1.2\nprint(ticket_count)\nprint(total_fee)"
   },
   {
    "name": "入力した名前で挨拶する",
    "code": "guest_name = input('受付で使うお名前を教えてください：')\nprint(guest_name + 'さん、席へご案内します')"
   }
  ]
 },
 "py4": {
  "label": "型と変換",
  "items": [
   {
    "name": "文字列同士を割ろうとする（エラーを探す）",
    "code": "total_text = input('合計金額を数字で入れてください：')\npeople_text = input('人数を数字で入れてください：')\nshare = total_text / people_text\nprint('1人あたり' + share + '円です')"
   },
   {
    "name": "同じ変数に違う型を入れる",
    "code": "item = '手帳'\nprint(item)\nitem = 8\nprint(item)\nitem = 12.5\nprint(item)"
   },
   {
    "name": "データ型を調べる",
    "code": "reading_count = 15\nprint(type(reading_count))"
   },
   {
    "name": "入力結果の型を調べる",
    "code": "favorite_color = input('好きな色を教えてください：')\nprint(type(favorite_color))"
   },
   {
    "name": "int型とstr型へ変換する",
    "code": "decimal_value = 7.8\nwhole_number = int(decimal_value)\nprint(whole_number)\nprint(type(whole_number))\ntext_value = str(decimal_value)\nprint(text_value)\nprint(type(text_value))\nprint(text_value * 2)"
   },
   {
    "name": "数値と文字列をつなごうとする（エラーを探す）",
    "code": "bill_text = input('会計の合計を入れてください：')\nbill = int(bill_text)\nguest_text = input('参加人数を入れてください：')\nguests = int(guest_text)\nshare = int(bill / guests)\nprint('1人あたり' + share + '円です')"
   }
  ]
 },
 "py5": {
  "label": "文字列の組み立て",
  "items": [
   {
    "name": "文字列連結でプロフィール表示",
    "code": "member_name = '青葉ミオ'\nyears = 31\nshoe_size = 23.5\nprint(member_name + 'さんは' + str(years) + '歳で、靴のサイズは' + str(shoe_size) + 'cmです')"
   },
   {
    "name": "formatで選手紹介",
    "code": "player_name = 'リオ'\nuniform_number = 9\ngoal_count = 14\nprint('{}選手は背番号{}で、今季{}得点しています'.format(player_name, uniform_number, goal_count))"
   },
   {
    "name": "formatで割り勘を表示",
    "code": "meal_total = int(input('食事代の合計を入れてください：'))\ndiners = int(input('人数を入れてください：'))\nshare = int(meal_total / diners)\nprint('1人あたり{}円です'.format(share))"
   },
   {
    "name": "f文字列で畑の記録",
    "code": "gardener_name = 'ソラ'\nplot_area = 18.5\ncrop_count = 6\nprint(f'{gardener_name}さんの畑は{plot_area}平方メートルで、{crop_count}種類の野菜を育てています')"
   }
  ]
 },
 "py6": {
  "label": "リスト",
  "items": [
   {
    "name": "3つの得点の合計と平均",
    "code": "reading_score = 76\nmath_score = 84\nscience_score = 91\nscore_total = reading_score + math_score + science_score\nscore_average = score_total / 3\nprint(f'合計は{score_total}点です')\nprint(f'平均は{score_average}点です')"
   },
   {
    "name": "リストを表示する",
    "code": "volunteers = ['ミオ', 'リオ', 'ソラ']\nprint(volunteers)"
   },
   {
    "name": "リストの先頭を取り出す",
    "code": "volunteers = ['ミオ', 'リオ', 'ソラ']\nprint(volunteers[0])"
   },
   {
    "name": "範囲外の添字（エラーを探す）",
    "code": "volunteers = ['ミオ', 'リオ', 'ソラ']\nprint(volunteers[3])"
   },
   {
    "name": "添字を使って合計する",
    "code": "lap_times = [42, 39, 45]\ntotal_time = lap_times[0] + lap_times[1] + lap_times[2]\nprint(f'3周の合計は{total_time}秒です')"
   },
   {
    "name": "sumで合計する",
    "code": "page_counts = [18, 24, 21]\ntotal_pages = sum(page_counts)\nprint(f'読んだページは合計{total_pages}ページです')"
   },
   {
    "name": "sumとlenで平均する",
    "code": "rainfall = [12, 18, 9, 15]\ntotal_rain = sum(rainfall)\naverage_rain = total_rain / len(rainfall)\nprint(f'合計{total_rain}mm、平均{average_rain}mmです')"
   },
   {
    "name": "appendで要素を追加する",
    "code": "book_titles = ['海辺の地図', '星の手紙', '森の台所']\nbook_titles.append('雨上がりの駅')\nbook_titles.append('小さな灯台')\nbook_titles.append('風の郵便局')\nprint(book_titles)"
   },
   {
    "name": "removeで要素を削除する",
    "code": "ribbon_colors = ['赤', '青', '黄']\nribbon_colors.remove('青')\nprint(ribbon_colors)"
   },
   {
    "name": "要素を書き換える",
    "code": "menu_items = ['味噌汁', '焼き魚', 'サラダ']\nmenu_items[1] = '煮物'\nprint(menu_items)"
   },
   {
    "name": "スライスで一部を取り出す",
    "code": "shelf_numbers = [3, 6, 9, 12, 15]\nprint(shelf_numbers[1:4])\nprint(shelf_numbers[3:])\nprint(shelf_numbers[:2])"
   },
   {
    "name": "負の添字で末尾を参照する",
    "code": "temperatures = [18, 21, 24, 22]\nprint(temperatures[-1])\nprint(temperatures[-2])"
   }
  ]
 },
 "py7": {
  "label": "辞書とタプル",
  "items": [
   {
    "name": "辞書を表示する",
    "code": "fruit_stock = {'りんご': 14, 'みかん': 9, '梨': 6}\nprint(fruit_stock)"
   },
   {
    "name": "キーで値を取り出す",
    "code": "fruit_stock = {'りんご': 14, 'みかん': 9, '梨': 6}\nprint(fruit_stock['みかん'])"
   },
   {
    "name": "辞書へ追加と更新",
    "code": "fruit_stock = {'りんご': 14, 'みかん': 9, '梨': 6}\nfruit_stock['ぶどう'] = 11\nfruit_stock['梨'] = 8\nprint(fruit_stock)"
   },
   {
    "name": "辞書から項目を削除する",
    "code": "fruit_stock = {'りんご': 14, 'みかん': 9, '梨': 6}\ndel fruit_stock['梨']\nprint(fruit_stock)"
   },
   {
    "name": "タプルの基本",
    "code": "point_counts = (12, 18, 9)\nprint(point_counts)\nprint(point_counts[0])\nprint(f'要素数は{len(point_counts)}個です')\nprint(f'合計は{sum(point_counts)}点です')"
   },
   {
    "name": "タプルを書き換えようとする（エラーを探す）",
    "code": "seat_numbers = (4, 7, 9)\nseat_numbers[0] = 5"
   },
   {
    "name": "要素が1つのリストと辞書",
    "code": "waiting_names = ['ミオ']\nroom_capacity = {'工作室': 16}\nprint(waiting_names)\nprint(room_capacity)"
   },
   {
    "name": "括弧だけではタプルにならない（エラーを探す）",
    "code": "desk_label = ('受付')\nprint(type(desk_label))"
   },
   {
    "name": "要素が1つのタプル",
    "code": "desk_label = ('受付',)\nprint(type(desk_label))"
   }
  ]
 },
 "py8": {
  "label": "集合と入れ子",
  "items": [
   {
    "name": "集合では重複がまとまる",
    "code": "badge_numbers = {5, 8, 5, 11}\nbadge_numbers.add(8)\nprint(badge_numbers)\nprint(f'要素数は{len(badge_numbers)}個です')\nprint(f'合計は{sum(badge_numbers)}です')"
   },
   {
    "name": "コレクションを変換する",
    "code": "room_capacity = {'工作室': 16, '音楽室': 24, '調理室': 16}\nvolunteers = ['ミオ', 'リオ', 'ソラ']\nprint(tuple(volunteers))\nprint(list(room_capacity))\nprint(set(room_capacity.values()))"
   },
   {
    "name": "辞書の中に辞書を入れる",
    "code": "mio_harvest = {'トマト': 18, 'きゅうり': 12, 'なす': 9}\nrio_harvest = {'トマト': 15, 'きゅうり': 20, 'なす': 7}\ngarden_records = {\n    'ミオ': mio_harvest,\n    'リオ': rio_harvest\n}\nprint(garden_records)\nprint(garden_records['リオ']['きゅうり'])"
   },
   {
    "name": "辞書の中に集合を入れる",
    "code": "club_interests = {\n    'ミオ': {'陶芸', '写真', '散歩'},\n    'リオ': {'写真', '料理', '陶芸', '陶芸'}\n}\nprint(club_interests)\nprint(club_interests['ミオ'])\nprint(club_interests['リオ'])"
   },
   {
    "name": "二次元リストを参照する",
    "code": "morning_counts = [2, 4, 6]\nevening_counts = [3, 5, 7]\ndaily_grid = [morning_counts, evening_counts]\nprint(daily_grid)\nprint(daily_grid[0])\nprint(daily_grid[1][2])"
   },
   {
    "name": "共通する趣味を求める",
    "code": "club_interests = {\n    'ミオ': {'陶芸', '写真', '散歩'},\n    'リオ': {'写真', '料理', '陶芸', '陶芸'}\n}\nshared_interests = club_interests['ミオ'] & club_interests['リオ']\nprint(shared_interests)"
   },
   {
    "name": "集合の演算",
    "code": "first_group = {2, 5, 8, 11}\nsecond_group = {5, 8, 14}\nprint(first_group | second_group)\nprint(first_group & second_group)\nprint(first_group - second_group)\nprint(first_group ^ second_group)"
   }
  ]
 },
 "py9": {
  "label": "条件分岐",
  "items": [
   {
    "name": "入力を受けて対話する",
    "code": "visitor_name = input('お名前を教えてください：')\nprint(f'{visitor_name}さん、図書室へようこそ')\nfavorite_season = input('好きな季節を教えてください：')\nprint(f'{favorite_season}の展示コーナーもありますよ')"
   },
   {
    "name": "ifとelseで返事を変える",
    "code": "visitor_name = input('お名前を教えてください：')\nprint(f'{visitor_name}さん、こんにちは')\nfavorite_drink = input('好きな飲み物を教えてください：')\nif favorite_drink == '麦茶':\n    print('夏の休憩にぴったりですね')\nelse:\n    print(f'{favorite_drink}も人気がありますよ')"
   },
   {
    "name": "字下げの位置に注意（エラーを探す）",
    "code": "exam_score = int(input('検定の得点を入れてください：'))\nif exam_score >= 70:\n    print('基準を満たしました')\n    print('修了証を受け取ってください')\nelse:\n    print('今回は基準に届きませんでした')\nprint('次回の案内を確認してください')"
   },
   {
    "name": "inで部分一致を調べる",
    "code": "visitor_name = input('お名前を教えてください：')\nprint(f'{visitor_name}さん、こんにちは')\nfavorite_drink = input('好きな飲み物を教えてください：')\nif '茶' in favorite_drink:\n    print('お茶の種類が豊富な店を紹介できます')\nelse:\n    print(f'{favorite_drink}も人気がありますよ')"
   },
   {
    "name": "リストに値があるか調べる",
    "code": "point_list = [18, 25, 12, 21]\nif 25 in point_list:\n    print('最高得点の回がありましたね')\nelse:\n    print('次回は25点を目指しましょう')"
   },
   {
    "name": "辞書にキーがなければ追加する",
    "code": "fruit_stock = {'りんご': 14, 'みかん': 9, '梨': 6}\nnew_fruit = input('追加したい果物の名前を入れてください：')\nif new_fruit in fruit_stock:\n    print('その果物は登録済みです')\nelse:\n    stock_count = int(input('在庫数を入れてください：'))\n    fruit_stock[new_fruit] = stock_count\nprint(fruit_stock)"
   },
   {
    "name": "比較の結果を表示する",
    "code": "quiz_score = int(input('小テストの得点を入れてください：'))\nprint(quiz_score >= 70)"
   },
   {
    "name": "名前と内容で条件分岐する",
    "code": "visitor_name = input('お名前を教えてください：')\nprint(f'{visitor_name}さん、こんにちは')\nif visitor_name == 'ミオ':\n    print('陶芸の作品が展示されていますよ')\nfavorite_snack = input('好きなおやつを教えてください：')\nif 'あん' in favorite_snack:\n    print('和菓子コーナーがおすすめです')\nelse:\n    print(f'{favorite_snack}もおいしいですね')"
   },
   {
    "name": "elifで範囲を判定する",
    "code": "exam_score = int(input('検定の得点を入れてください：'))\nif exam_score < 0 or exam_score > 100:\n    print('得点の範囲を確認してください')\n    print('もう一度入力してください')\nelif exam_score >= 70:\n    print('基準を満たしました')\n    print('修了証を受け取ってください')\nelse:\n    print('今回は基準に届きませんでした')\n    print('次回の案内を確認してください')"
   },
   {
    "name": "入れ子の条件で夕食を選ぶ",
    "code": "print('質問には y か n で答えてください')\nhas_budget = input('外食の予算はありますか：')\nif has_budget == 'y':\n    is_hungry = input('しっかり食べたい気分ですか：')\n    likes_spicy = input('辛い料理が好きですか：')\n    if is_hungry == 'y' and likes_spicy == 'y':\n        print('香辛料の効いた煮込み料理の店はいかがですか')\n    elif is_hungry == 'y':\n        print('定食屋はいかがですか')\n    elif likes_spicy == 'y':\n        print('担々麺の店はいかがですか')\n    else:\n        print('そば屋はいかがですか')\n    wants_dessert = input('デザートも食べますか：')\n    if wants_dessert == 'y':\n        print('近くのプリン専門店もおすすめです')\nelse:\n    print('家でゆっくり食べましょう')"
   }
  ]
 },
 "py10": {
  "label": "繰り返し",
  "items": [
   {
    "name": "同じ処理を手で繰り返す",
    "code": "print('夜空を見上げましょう')\nstar_count = 0\nstar_count += 1\nprint(f'流れ星を{star_count}個見つけました')\nstar_count += 1\nprint(f'流れ星を{star_count}個見つけました')\nstar_count += 1\nprint(f'流れ星を{star_count}個見つけました')\nprint('今夜の観察はここまでです')"
   },
   {
    "name": "whileで数える",
    "code": "wave_count = 0\nwhile wave_count < 4:\n    wave_count += 1\n    print(f'波が{wave_count}回寄せました')\nprint('海岸の観察を終えます')"
   },
   {
    "name": "カウンタの更新忘れ（エラーを探す）",
    "code": "star_count = 0\nwhile star_count < 4:\n    print(f'流れ星を{star_count}個見つけました')\nprint('今夜の観察はここまでです')"
   },
   {
    "name": "フラグと入力で繰り返す",
    "code": "is_reading = True\npage_count = 0\nwhile is_reading == True:\n    page_count += 1\n    print(f'{page_count}ページ目を読みました')\n    answer = input('今日はここで閉じますか（y/n）：')\n    if answer == 'y':\n        is_reading = False\nprint('しおりを挟みました')"
   },
   {
    "name": "whileで入力を集める",
    "code": "finished_count = 0\nparticipant_total = int(input('参加者の人数を入れてください：'))\nrecord_times = []\nwhile finished_count < participant_total:\n    finished_count += 1\n    record_time = int(input(f'{finished_count}人目の記録（秒）を入れてください：'))\n    record_times.append(record_time)\nprint(record_times)\nif participant_total > 0:\n    print(f'平均記録は{sum(record_times) / participant_total}秒です')"
   },
   {
    "name": "whileでリストを判定する",
    "code": "temperatures = [24, 29, 21, 27]\nindex = 0\nwhile index < len(temperatures):\n    if temperatures[index] >= 25:\n        print('暑い日です')\n    else:\n        print('過ごしやすい日です')\n    index += 1"
   },
   {
    "name": "forでリストを判定する",
    "code": "humidity_values = [48, 63, 55, 71]\nfor humidity in humidity_values:\n    if humidity >= 60:\n        print('湿気が多めです')\n    else:\n        print('比較的さらっとしています')"
   },
   {
    "name": "rangeで繰り返す",
    "code": "for repeat_number in range(4):\n    print('朝の体操を始めましょう')"
   },
   {
    "name": "条件に合う値を集める",
    "code": "shoe_sizes = [23.5, 26.0, 22.5, 24.0, 27.5, 23.0, 25.5, 24.5]\nwanted_count = 3\nselected_sizes = []\nfor shoe_size in shoe_sizes:\n    if 23 <= shoe_size < 25:\n        if len(selected_sizes) < wanted_count:\n            selected_sizes.append(shoe_size)\nprint(selected_sizes)"
   },
   {
    "name": "breakで抽出を終える",
    "code": "shoe_sizes = [23.5, 26.0, 22.5, 24.0, 27.5, 23.0, 25.5, 24.5]\nwanted_count = 3\nselected_sizes = []\nfor shoe_size in shoe_sizes:\n    if 23 <= shoe_size < 25:\n        selected_sizes.append(shoe_size)\n        if len(selected_sizes) == wanted_count:\n            break\nprint(selected_sizes)"
   },
   {
    "name": "continueで不要な値を飛ばす",
    "code": "temperature_records = [19, 26, '未測定', 23, 31, 24, 17, '欠測', 25]\nselected_temperatures = []\nfor record in temperature_records:\n    if not isinstance(record, int):\n        continue\n    if record < 20 or record >= 30:\n        continue\n    selected_temperatures.append(record)\nprint(selected_temperatures)"
   },
   {
    "name": "whileで5回数える",
    "code": "count = 0\nwhile count < 5:\n    count += 1\nprint(\"最後の数:\", count)"
   },
   {
    "name": "条件の境界を確認する",
    "code": "count = 1\nsteps = 0\nwhile count <= 5:\n    count += 1\n    steps += 1\nprint(\"繰り返した回数:\", steps)\nprint(\"最後の数:\", count)"
   },
   {
    "name": "リストの長さまで数える",
    "code": "values = [14, 27, 9, 42, 31]\nindex = 0\nwhile index < len(values):\n    index += 1\nprint(\"要素の数:\", index)"
   },
   {
    "name": "rangeで順に表示する",
    "code": "for number in range(6):\n    print(number)"
   },
   {
    "name": "リストを直接繰り返す",
    "code": "for value in [14, 27, 9, 42, 31]:\n    print(value)"
   },
   {
    "name": "変数に入れたリストを繰り返す",
    "code": "values = [14, 27, 9, 42, 31]\nfor value in values:\n    print(value)"
   },
   {
    "name": "breakで途中で終える",
    "code": "for value in [14, 27, 9, 42, 31]:\n    if value >= 40:\n        break\n    print(value)"
   },
   {
    "name": "continueで一つ飛ばす",
    "code": "for value in [14, 27, 9, 42, 31]:\n    if value >= 40:\n        continue\n    print(value)"
   },
   {
    "name": "答えに応じて繰り返す",
    "code": "answers = [\"y\", \"y\", \"n\"]\ncups = 1\nprint(\"お茶をどうぞ\")\nfor answer in answers:\n    print(cups, \"杯目を飲みました\")\n    if answer == \"y\":\n        cups += 1\n    else:\n        break\nprint(\"ごちそうさまでした\")"
   },
   {
    "name": "カウントダウンを表示する",
    "code": "for number in range(8, 0, -1):\n    print(number, end=\"、\")\nprint(\"出発!\")"
   },
   {
    "name": "二重ループで掛け算表",
    "code": "for row in range(1, 10):\n    for col in range(1, 10):\n        print(f\"{row}×{col}={row * col}\")"
   },
   {
    "name": "偶数の段を飛ばす",
    "code": "for row in range(1, 10):\n    if row % 2 == 0:\n        continue\n    for col in range(1, 10):\n        print(f\"{row}×{col}={row * col}\")"
   },
   {
    "name": "大きい積の手前で止める",
    "code": "for row in range(1, 10):\n    if row % 2 == 0:\n        continue\n    for col in range(1, 10):\n        if row * col > 45:\n            break\n        print(f\"{row}×{col}={row * col}\")"
   },
   {
    "name": "測定値をリストへ集める",
    "code": "sample_inputs = [18.5, 19.0, 20.4, 21.1, 20.8, 22.0, 21.6, 20.9, 19.7, 18.9]\ntemperatures = []\nfor value in sample_inputs:\n    temperatures.append(value)\nprint(temperatures)"
   },
   {
    "name": "時刻と測定値を並べる",
    "code": "temperatures = [18.5, 19.0, 20.4, 21.1, 20.8, 22.0, 21.6, 20.9, 19.7, 18.9]\nfor index in range(len(temperatures)):\n    print(f\"{index + 7}時 {temperatures[index]}度\")"
   },
   {
    "name": "欠けた値を印に置き換える",
    "code": "temperatures = [18.5, 19.0, 20.4, 21.1, 20.8, 22.0, 21.6, 20.9, 19.7, 18.9]\ncleaned = []\nfor index in range(len(temperatures)):\n    if index == 4:\n        cleaned.append(\"欠測\")\n    else:\n        cleaned.append(temperatures[index])\nprint(temperatures)\nprint(cleaned)"
   },
   {
    "name": "数値だけを平均する",
    "code": "cleaned = [18.5, 19.0, 20.4, 21.1, \"欠測\", 22.0, 21.6, 20.9, 19.7, 18.9]\ntotal = 0\nvalid = 0\nfor value in cleaned:\n    if isinstance(value, float):\n        total += value\n        valid += 1\nprint(\"平均:\", round(total / valid, 2))"
   },
   {
    "name": "前の二つを足して数列を作る",
    "code": "sequence = [2, 3]\nnext_value = sum(sequence)\nwhile next_value <= 800:\n    sequence.append(next_value)\n    next_value = sequence[-1] + sequence[-2]\nprint(sequence)"
   },
   {
    "name": "隣り合う数の比を求める",
    "code": "sequence = [2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610]\nratios = []\nfor index in range(len(sequence) - 1):\n    ratios.append(sequence[index + 1] / sequence[index])\nprint(ratios)"
   },
   {
    "name": "比を小数第3位まで切り捨てる",
    "code": "ratios = [1.5, 1.6666667, 1.6, 1.625, 1.6153846, 1.6190476]\nfor index in range(len(ratios)):\n    ratios[index] = int(ratios[index] * 1000) / 1000\nprint(ratios)"
   }
  ]
 },
 "py11": {
  "label": "入力と計算の応用",
  "items": [
   {
    "name": "身長と体重からBMIを求める",
    "code": "height_cm = int(input('身長をcmで入れてください：'))\nheight_m = height_cm / 100\nweight_kg = float(input('体重をkgで入れてください：'))\nbmi_value = weight_kg / height_m / height_m\nprint(f'BMIは{bmi_value:.1f}です')"
   },
   {
    "name": "同時入力と累乗でBMIを求める",
    "code": "height_m, weight_kg = int(input('身長をcmで入れてください：')) / 100, \\\n    float(input('体重をkgで入れてください：'))\nprint(f'BMIは{weight_kg / height_m ** 2:.1f}です')"
   }
  ]
 },
 "py12": {
  "label": "コレクションの応用",
  "items": [
   {
    "name": "5教科の合計と平均",
    "code": "subject_scores = []\nsubject_scores.append(int(input('音楽の得点を入れてください：')))\nsubject_scores.append(int(input('図工の得点を入れてください：')))\nsubject_scores.append(int(input('体育の得点を入れてください：')))\nsubject_scores.append(int(input('家庭科の得点を入れてください：')))\nsubject_scores.append(int(input('情報の得点を入れてください：')))\nprint(f'合計{sum(subject_scores)}点、平均{sum(subject_scores) / len(subject_scores)}点です')"
   },
   {
    "name": "集合で共通率を求める",
    "code": "mio_interests = {'陶芸', '写真', '散歩', '園芸', '読書'}\nrio_interests = {'写真', '料理', '園芸', '音楽', '旅行'}\ninput('準備ができたらEnterキーを押してください')\nshared_interests = mio_interests & rio_interests\nall_interests = mio_interests | rio_interests\nshared_rate = len(shared_interests) / len(all_interests) * 100\nprint(f'共通する興味の割合は{shared_rate:.1f}％です')"
   }
  ]
 },
 "py13": {
  "label": "条件分岐の応用",
  "items": [
   {
    "name": "月の日数を判定する",
    "code": "month_number = int(input('調べたい月を数字で入れてください：'))\nif month_number in [1, 3, 5, 7, 8, 10, 12]:\n    print('31日ある月です')\nelse:\n    if month_number != 2:\n        print('30日ある月です')\n    else:\n        print('ほかの月より日数が少ない月です')\n    print('カレンダーで確認してみましょう')\nprint(f'選んだのは{month_number}月です')"
   },
   {
    "name": "andで2つの条件を調べる",
    "code": "is_ready = False\nticket_count = 17\nif is_ready == False and ticket_count < 20:\n    print('受付を開始できます')"
   },
   {
    "name": "偶数か奇数か判定する",
    "code": "target_number = int(input('判定したい整数を入れてください：'))\nif target_number % 2 == 0:\n    print('偶数です')\nelse:\n    print('奇数です')"
   },
   {
    "name": "挨拶で返事を分ける",
    "code": "greeting_text = input('挨拶を入力してください：')\nif greeting_text == 'おはよう':\n    print('今日も元気に始めましょう')\nelif greeting_text == '調子はどう':\n    print('順調です')\nelif greeting_text == 'またね':\n    print('気をつけて帰ってください')\nelse:\n    print('もう一度聞かせてください')"
   }
  ]
 },
 "py14": {
  "label": "関数",
  "items": [
   {
    "name": "関数を使わずに平均を求める",
    "code": "members = [\"ユキ\", \"ソラ\"]\nresults = {}\nsample_scores = {\"ユキ\": [72, 85, 90], \"ソラ\": [64, 78, 81]}\nfor member in members:\n    points = sample_scores[member]\n    results[member] = sum(points) / len(points)\nfor member in members:\n    print(member, \"の平均は\", round(results[member], 1), \"点です\")"
   },
   {
    "name": "処理を関数に分ける見取り図",
    "code": "def read_points(member):\n    data = {\"ミオ\": [88, 76, 92], \"レン\": [69, 84, 77]}\n    return data[member]\n\ndef mean_of(points):\n    return sum(points) / len(points)\n\ndef show_result(member, mean):\n    print(member, \"の平均は\", round(mean, 1), \"点です\")\n\nfor member in [\"ミオ\", \"レン\"]:\n    show_result(member, mean_of(read_points(member)))"
   },
   {
    "name": "引数のない関数を定義する",
    "code": "def greet_shop():\n    print(\"ようこそ、星空文具店へ\")\n\nprint(\"関数の定義が終わりました\")"
   },
   {
    "name": "定義した関数を呼び出す",
    "code": "def greet_shop():\n    print(\"ようこそ、星空文具店へ\")\n\ngreet_shop()\ngreet_shop()"
   },
   {
    "name": "関数の中の変数は外と別物",
    "code": "def announce():\n    label = \"受付中\"\n    print(\"店内の表示:\", label)\n\nlabel = \"準備中\"\nannounce()\nprint(\"外側の表示:\", label)"
   },
   {
    "name": "引数で名前を受け取る",
    "code": "def welcome(visitor):\n    print(\"こんにちは、\" + visitor + \"さん\")\n\nwelcome(\"アオイ\")\nwelcome(\"ハル\")"
   },
   {
    "name": "複数の引数を渡す",
    "code": "def show_card(title, pages, genre):\n    print(\"題名:\", title)\n    print(\"ページ数:\", pages)\n    print(\"ジャンル:\", genre)\n\nshow_card(\"月明かりの地図\", 248, \"冒険\")"
   },
   {
    "name": "平均を表示する関数",
    "code": "def show_mean(values):\n    result = sum(values) / len(values)\n    print(\"平均は\", round(result, 2), \"です\")\n\nshow_mean([12, 18, 21, 15])"
   },
   {
    "name": "入力の代わりに用意した値を使う",
    "code": "def collect_times(runner):\n    records = {\"カイ\": [13.2, 12.8, 13.5], \"ノア\": [14.1, 13.7, 13.9]}\n    print(runner, \"の記録を読み込みました\")\n    return records[runner]\n\ndef show_mean(values):\n    print(\"平均タイムは\", round(sum(values) / len(values), 2), \"秒です\")\n\nshow_mean(collect_times(\"カイ\"))"
   },
   {
    "name": "関数内の変数を外で使う（エラーを探す）",
    "code": "def prepare_box():\n    items = [\"鉛筆\", \"消しゴム\", \"定規\"]\n    print(\"箱を用意しました\")\n\nprepare_box()\nprint(items)"
   },
   {
    "name": "戻り値を受け取る",
    "code": "def add_tax(price, tax):\n    total = price + tax\n    return total\n\npayment = add_tax(1480, 118)\nprint(\"支払いは\", payment, \"円です\")"
   },
   {
    "name": "入力・計算・表示を分ける",
    "code": "def get_points(member):\n    table = {\"リオ\": [91, 83, 87], \"メイ\": [74, 89, 80]}\n    return table[member]\n\ndef mean_of(points):\n    return sum(points) / len(points)\n\ndef report(member, mean):\n    print(member, \"の平均は\", round(mean, 1), \"点です\")\n\nfor member in [\"リオ\", \"メイ\"]:\n    report(member, mean_of(get_points(member)))"
   },
   {
    "name": "二つの値をまとめて返す",
    "code": "def around_value(base, step):\n    return base + step, base - step\n\nhigher, lower = around_value(640, 25)\nprint(\"大きい方:\", higher)\nprint(\"小さい方:\", lower)"
   },
   {
    "name": "タプルで受け取る",
    "code": "def around_value(base, step):\n    return (base + step, base - step)\n\n(higher, lower) = around_value(512, 32)\nprint(higher, lower)"
   },
   {
    "name": "毎回すべての引数を渡す",
    "code": "def plan_day(morning, noon, evening):\n    print(\"朝:\", morning, \"/ 昼:\", noon, \"/ 夜:\", evening)\n\nplan_day(\"散歩\", \"読書\", \"映画\")\nplan_day(\"掃除\", \"買い物\", \"料理\")\nplan_day(\"勉強\", \"運動\", \"音楽\")"
   },
   {
    "name": "デフォルト引数を使う",
    "code": "def plan_day(morning, noon, evening=\"読書\"):\n    print(\"朝:\", morning, \"/ 昼:\", noon, \"/ 夜:\", evening)\n\nplan_day(\"散歩\", \"買い物\")\nplan_day(\"掃除\", \"運動\", \"映画\")\nplan_day(\"勉強\", \"料理\")"
   },
   {
    "name": "複数のデフォルト引数",
    "code": "def order_set(main, side=\"サラダ\", drink=\"麦茶\"):\n    print(main, side, drink)\n\norder_set(\"焼き魚\", \"味噌汁\", \"ほうじ茶\")\norder_set(\"鶏の照り焼き\")"
   },
   {
    "name": "キーワード引数で順番を変える",
    "code": "def order_set(main, side=\"サラダ\", drink=\"麦茶\"):\n    print(main, side, drink)\n\norder_set(main=\"野菜炒め\", drink=\"レモネード\")\norder_set(drink=\"ココア\", main=\"オムレツ\")\norder_set(\"パスタ\", drink=\"アイスティー\")"
   },
   {
    "name": "タプルを引数で渡す",
    "code": "def show_menu(main, side, dessert_items=()):\n    print(\"主菜:\", main)\n    print(\"副菜:\", side)\n    for item in dessert_items:\n        print(\"甘いもの:\", item)\n\nshow_menu(\"ハンバーグ\", \"温野菜\", (\"プリン\", \"果物\"))"
   },
   {
    "name": "可変長引数で受け取る",
    "code": "def show_menu(main, side, *dessert_items):\n    print(\"主菜:\", main)\n    print(\"副菜:\", side)\n    for item in dessert_items:\n        print(\"甘いもの:\", item)\n\nshow_menu(\"焼きそば\", \"紅しょうが\", \"ゼリー\", \"ヨーグルト\")"
   },
   {
    "name": "グローバル変数を関数で読む",
    "code": "shop_name = \"あかり書店\"\n\ndef show_shop():\n    print(\"お店の名前は\" + shop_name + \"です\")\n\nshow_shop()"
   },
   {
    "name": "同名のローカル変数は外を変えない",
    "code": "status = \"営業中\"\n\ndef mark_closed():\n    status = \"本日終了\"\n    print(\"関数の中:\", status)\n\nmark_closed()\nprint(\"関数の外:\", status)"
   },
   {
    "name": "globalで外の変数を書き換える",
    "code": "status = \"準備中\"\n\ndef open_shop():\n    global status\n    status = \"営業中\"\n\ndef show_status():\n    print(\"現在:\", status)\n\nopen_shop()\nshow_status()"
   }
  ]
 },
 "py15": {
  "label": "オブジェクトと参照",
  "items": [
   {
    "name": "文字列のformatとリストへの追加",
    "code": "template = \"三番目の担当は{}さんです\"\nstaff = [\"ユナ\", \"タク\"]\nstaff.append(\"サラ\")\nprint(template.format(staff[2]))"
   },
   {
    "name": "数値とリストのメソッド",
    "code": "number = 45\nprint(\"二進数で必要な桁数:\", number.bit_length())\ncolors = [\"赤\", \"青\"]\ncolors.append(\"緑\")\nprint(colors)"
   },
   {
    "name": "文字列を分けて整える",
    "code": "record = \"ミナ, ab \"\nname, group = record.split(\",\")\ngroup = group.strip().upper()\nprint(name.strip(), \"さんのグループは\", group, \"です\")"
   },
   {
    "name": "型ごとの初期値の作り方",
    "code": "count_a = 0\ncount_b = int()\ncount_c = int(17)\nitems_a = []\nitems_b = list()\nitems_c = list((\"春\", \"夏\"))\nprint(count_a, count_b, count_c)\nprint(items_a, items_b, items_c)"
   },
   {
    "name": "クラスとメソッド",
    "code": "class Explorer:\n    name = \"ルカ\"\n    stamina = 64\n\n    def rest(self, hours):\n        print(self.name, \"は\", hours, \"時間休みました\")\n        self.stamina += hours * 4\n\nhero = Explorer()\nhero.rest(3)\nprint(hero.name, \"の体力は\", hero.stamina, \"です\")"
   },
   {
    "name": "等しいことと同一であること",
    "code": "box_a = [24, 36, 48]\nbox_b = [24, 36, 48]\nprint(\"内容が等しい:\", box_a == box_b)\nprint(\"同じオブジェクト:\", box_a is box_b)\nprint(\"idが等しい:\", id(box_a) == id(box_b))"
   },
   {
    "name": "リストの代入は参照の共有",
    "code": "left = [15, 25, 35]\nright = [15, 25, 35]\nleft = right\nleft[0] = 99\nprint(\"left:\", left)\nprint(\"right:\", right)"
   },
   {
    "name": "リストを渡すと中身が変わる",
    "code": "def add_mark(words):\n    for i in range(len(words)):\n        words[i] = words[i] + \"★\"\n    return words\n\noriginal = [\"りんご\", \"みかん\", \"ぶどう\"]\nchanged = add_mark(original)\nprint(\"変更後:\", changed)\nprint(\"元の変数:\", original)"
   },
   {
    "name": "コピーを渡して元を守る",
    "code": "def add_mark(words):\n    for i in range(len(words)):\n        words[i] = words[i] + \"★\"\n    return words\n\noriginal = [\"りんご\", \"みかん\", \"ぶどう\"]\ncopied = []\nfor word in original:\n    copied.append(word)\nchanged = add_mark(copied)\nprint(\"変更後:\", changed)\nprint(\"元の変数:\", original)"
   },
   {
    "name": "文字列を渡しても元は変わらない",
    "code": "def add_mark(word):\n    word = word + \"★\"\n    return word\n\noriginal = \"さくら\"\nchanged = add_mark(original)\nprint(\"変更後:\", changed)\nprint(\"元の変数:\", original)"
   },
   {
    "name": "変更できる型とできない型のid",
    "code": "items = []\nbefore = id(items)\nitems.append(\"地図\")\nprint(\"リストのidは同じ:\", before == id(items))\n\nword = \"星\"\nbefore_word = id(word)\nword = word + \"空\"\nprint(\"文字列のidは同じ:\", before_word == id(word))\nprint(word)"
   }
  ]
 },
 "py16": {
  "label": "モジュールとライブラリ",
  "items": [
   {
    "name": "メモを追記する考え方",
    "code": "import io\n\nnotebook = io.StringIO(\"昨日のメモ\\n\")\nnotebook.seek(0, io.SEEK_END)\nnotebook.write(\"今日は図書館へ行った\\n\")\nprint(notebook.getvalue())"
   },
   {
    "name": "withで自動的に閉じる",
    "code": "import io\n\nwith io.StringIO() as notebook:\n    notebook.write(\"散歩の記録\\n\")\n    notebook.write(\"花壇の写真を撮った\\n\")\n    result = notebook.getvalue()\nprint(result)"
   },
   {
    "name": "mathモジュールを読み込む",
    "code": "import math\n\nvalue = math.sqrt(2)\nprint(\"2の平方根:\", value)\nprint(\"切り捨て:\", math.floor(value))\nprint(\"切り上げ:\", math.ceil(value))"
   },
   {
    "name": "モジュールに別名を付ける",
    "code": "import math as mt\n\nvalue = mt.sqrt(3)\nprint(\"3の平方根:\", value)\nprint(\"切り捨て:\", mt.floor(value))\nprint(\"切り上げ:\", mt.ceil(value))"
   },
   {
    "name": "必要な名前だけ取り込む",
    "code": "from math import sqrt, floor\n\nvalue = sqrt(5)\nprint(\"5の平方根:\", value)\nprint(\"切り捨て:\", floor(value))"
   },
   {
    "name": "同名の関数で上書きされる",
    "code": "from math import floor\n\ndef floor(message):\n    print(\"記録します:\", message)\n\nfloor(\"点検が終わりました\")"
   },
   {
    "name": "取り込む名前に別名を付ける",
    "code": "from math import sqrt as root, floor as round_down\n\nvalue = root(7)\nprint(value)\nprint(round_down(value))"
   },
   {
    "name": "ワイルドカードで取り込む",
    "code": "from math import *\n\nvalue = sqrt(11)\nprint(value)\nprint(floor(value), ceil(value))"
   },
   {
    "name": "パッケージをそのまま読み込む",
    "code": "import urllib.parse\n\nquery = urllib.parse.quote(\"星空 観察\")\nprint(query)"
   },
   {
    "name": "パッケージからモジュールを取り込む",
    "code": "from urllib import parse\n\nparts = parse.urlparse(\"https://example.invalid/search?q=moon\")\nprint(parts.netloc)\nprint(parts.path)\nprint(parts.query)"
   },
   {
    "name": "モジュールから関数を取り込む",
    "code": "from urllib.parse import parse_qs\n\nvalues = parse_qs(\"color=blue&size=large\")\nprint(values)"
   },
   {
    "name": "数値の変化を文字で描く",
    "code": "temperatures = [21.5, 22.0, 23.4, 22.8, 24.1, 23.6]\nfor index, temp in enumerate(temperatures, start=1):\n    bar = \"#\" * int((temp - 20) * 4)\n    print(index, \"日目\", temp, bar)"
   },
   {
    "name": "Web応答を受け取る流れの模型",
    "code": "def fake_get(address):\n    return {\"status\": 200, \"body\": \"お知らせ: 明日は晴れの予報です\", \"url\": address}\n\nresponse = fake_get(\"https://example.invalid/news\")\nprint(\"状態:\", response[\"status\"])\nprint(response[\"body\"])"
   },
   {
    "name": "HTTP通信の手順の模型",
    "code": "class FakeConnection:\n    def __init__(self, host):\n        self.host = host\n        self.path = \"\"\n    def request(self, method, path):\n        self.path = path\n        print(method, self.host + path)\n    def read(self):\n        return \"見本のページ本文です\"\n    def close(self):\n        print(\"接続を閉じました\")\n\nconn = FakeConnection(\"example.invalid\")\nconn.request(\"GET\", \"/guide\")\nprint(conn.read())\nconn.close()"
   }
  ]
 },
 "py17": {
  "label": "外部サービスとデータ処理",
  "items": [
   {
    "name": "ページ本文から語を探す模型",
    "code": "page_text = \"新しい案内です。安全点検の予定と、休館日のお知らせがあります。\"\nkeywords = [\"安全点検\", \"故障\"]\nfound = [word for word in keywords if word in page_text]\nif found:\n    print(\"見つかった語:\", found)\nelse:\n    print(\"対象の語はありませんでした\")"
   },
   {
    "name": "メモリ上のデータベースを使う",
    "code": "import sqlite3\n\nwith sqlite3.connect(\":memory:\") as conn:\n    conn.execute(\"CREATE TABLE members (id INTEGER, name TEXT)\")\n    conn.executemany(\"INSERT INTO members VALUES (?, ?)\", [(1, \"ユキ\"), (2, \"ソラ\")])\n    for row in conn.execute(\"SELECT id, name FROM members ORDER BY id\"):\n        print(row[0], row[1])"
   },
   {
    "name": "画面部品の状態を模型で試す",
    "code": "class ButtonModel:\n    def __init__(self, label):\n        self.label = label\n        self.clicked = 0\n    def click(self):\n        self.clicked += 1\n        print(self.label, \"が押されました:\", self.clicked, \"回目\")\n\nbutton = ButtonModel(\"あいさつ\")\nbutton.click()\nbutton.click()"
   },
   {
    "name": "Webページを返す関数の模型",
    "code": "def home_page():\n    fixed_time = \"2030年4月5日 9時30分\"\n    html = \"<!DOCTYPE html><html><body>\"\n    html += \"<h1>見本ページ</h1><p>\" + fixed_time + \"</p>\"\n    html += \"</body></html>\"\n    return html\n\nprint(home_page())"
   },
   {
    "name": "センサー値を読む流れの模型",
    "code": "readings = [\n    {\"temperature\": 23.4, \"humidity\": 48},\n    {\"temperature\": 23.8, \"humidity\": 47},\n    {\"temperature\": 24.1, \"humidity\": 46},\n]\nfor data in readings:\n    print(\"温度:\", data[\"temperature\"], \"湿度:\", data[\"humidity\"])"
   },
   {
    "name": "対話APIへ送る形の模型",
    "code": "def fake_chat(messages):\n    question = messages[-1][\"content\"]\n    return \"受け取りました: \" + question\n\nmessages = [{\"role\": \"user\", \"content\": \"短い物語の題名を考えて\"}]\nanswer = fake_chat(messages)\nprint(answer)"
   },
   {
    "name": "表データを集計する",
    "code": "records = [\n    {\"month\": 1, \"visitors\": 120},\n    {\"month\": 1, \"visitors\": 150},\n    {\"month\": 2, \"visitors\": 180},\n    {\"month\": 2, \"visitors\": 210},\n]\ntotals = {}\ncounts = {}\nfor row in records:\n    month = row[\"month\"]\n    totals[month] = totals.get(month, 0) + row[\"visitors\"]\n    counts[month] = counts.get(month, 0) + 1\nfor month in sorted(totals):\n    print(month, \"月の平均:\", totals[month] / counts[month])"
   },
   {
    "name": "宇都宮の今日の天気（天気予報API・1日）",
    "code": "import urllib.request\nimport json\n\n# 宇都宮市の位置情報\nlatitude = 36.5658\nlongitude = 139.8836\n\n# 天気予報API\nurl = (\n    \"https://api.open-meteo.com/v1/forecast\"\n    \"?latitude=36.5658\"\n    \"&longitude=139.8836\"\n    \"&daily=weather_code,temperature_2m_max,\"\n    \"temperature_2m_min,precipitation_probability_max\"\n    \"&timezone=Asia%2FTokyo\"\n    \"&forecast_days=1\"\n)\n\ntry:\n    # 天気情報を取得\n    with urllib.request.urlopen(url, timeout=15) as response:\n        data = json.loads(response.read().decode(\"utf-8\"))\n\n    daily = data[\"daily\"]\n\n    # 天気コード\n    weather_codes = {\n        0: \"快晴\",\n        1: \"晴れ\",\n        2: \"晴れ時々曇り\",\n        3: \"曇り\",\n        45: \"霧\",\n        48: \"霧\",\n        51: \"弱い霧雨\",\n        53: \"霧雨\",\n        55: \"強い霧雨\",\n        61: \"弱い雨\",\n        63: \"雨\",\n        65: \"大雨\",\n        71: \"弱い雪\",\n        73: \"雪\",\n        75: \"大雪\",\n        80: \"にわか雨\",\n        81: \"雨\",\n        82: \"強い雨\",\n        95: \"雷雨\"\n    }\n\n    # データを取り出す\n    date = daily[\"time\"][0]\n    code = daily[\"weather_code\"][0]\n    max_temp = daily[\"temperature_2m_max\"][0]\n    min_temp = daily[\"temperature_2m_min\"][0]\n    rain = daily[\"precipitation_probability_max\"][0]\n\n    weather = weather_codes.get(code, \"その他\")\n\n    # 結果を表示\n    print(\"================================\")\n    print(\"       宇都宮市の今日の天気\")\n    print(\"================================\")\n    print(\"日付：\", date)\n    print(\"天気：\", weather)\n    print(\"最高気温：\", max_temp, \"℃\")\n    print(\"最低気温：\", min_temp, \"℃\")\n    print(\"降水確率：\", rain, \"%\")\n    print(\"================================\")\n\nexcept Exception as e:\n    print(\"天気情報を取得できませんでした。\")\n    print(\"エラー内容：\", e)\n"
   },
   {
    "name": "宇都宮の天気予報（3日間・1時間ごと）",
    "code": "import urllib.request\nimport json\nfrom datetime import datetime\n\n# ==================================\n# 宇都宮市の天気予報（3日間）\n# ==================================\n\nlatitude = 36.5658\nlongitude = 139.8836\n\nurl = (\n    \"https://api.open-meteo.com/v1/forecast\"\n    \"?latitude=36.5658\"\n    \"&longitude=139.8836\"\n    \"&hourly=temperature_2m,\"\n    \"apparent_temperature,\"\n    \"relative_humidity_2m,\"\n    \"precipitation_probability,\"\n    \"precipitation,\"\n    \"wind_speed_10m,\"\n    \"weather_code\"\n    \"&timezone=Asia%2FTokyo\"\n    \"&forecast_days=3\"\n)\n\n# 天気コードを日本語に変換\nweather_dict = {\n    0: \"快晴\",\n    1: \"晴れ\",\n    2: \"晴れ時々曇り\",\n    3: \"曇り\",\n    45: \"霧\",\n    48: \"霧\",\n    51: \"霧雨\",\n    53: \"霧雨\",\n    55: \"強い霧雨\",\n    61: \"弱い雨\",\n    63: \"雨\",\n    65: \"大雨\",\n    71: \"弱い雪\",\n    73: \"雪\",\n    75: \"大雪\",\n    80: \"にわか雨\",\n    81: \"雨\",\n    82: \"強い雨\",\n    95: \"雷雨\"\n}\n\ntry:\n    print(\"天気情報を取得しています...\")\n\n    # APIからデータを取得\n    with urllib.request.urlopen(url, timeout=20) as response:\n        data = json.loads(response.read().decode(\"utf-8\"))\n\n    hourly = data[\"hourly\"]\n\n    times = hourly[\"time\"]\n    temps = hourly[\"temperature_2m\"]\n    feels = hourly[\"apparent_temperature\"]\n    humidity = hourly[\"relative_humidity_2m\"]\n    rain_prob = hourly[\"precipitation_probability\"]\n    rain = hourly[\"precipitation\"]\n    wind = hourly[\"wind_speed_10m\"]\n    codes = hourly[\"weather_code\"]\n\n    print(\"\\n\")\n    print(\"=\" * 75)\n    print(\"       宇都宮市 3日間・1時間ごとの天気予報\")\n    print(\"=\" * 75)\n\n    current_date = \"\"\n\n    # 72時間分のデータを表示\n    for i in range(len(times)):\n\n        dt = datetime.fromisoformat(times[i])\n        date = dt.strftime(\"%Y年%m月%d日\")\n\n        # 日付が変わったら見出しを表示\n        if date != current_date:\n            current_date = date\n\n            print(\"\\n\")\n            print(\"-\" * 75)\n            print(\"【\", date, \"】\")\n            print(\"-\" * 75)\n\n            print(\n                \"時刻   天気       気温  体感  湿度  \"\n                \"降水確率  降水量  風速\"\n            )\n            print(\"-\" * 75)\n\n        weather = weather_dict.get(codes[i], \"その他\")\n\n        print(\n            f\"{dt.strftime('%H:%M')}  \"\n            f\"{weather:<8} \"\n            f\"{temps[i]:5.1f}℃ \"\n            f\"{feels[i]:5.1f}℃ \"\n            f\"{humidity[i]:3}%  \"\n            f\"{rain_prob[i]:3}%     \"\n            f\"{rain[i]:4.1f}mm  \"\n            f\"{wind[i]:4.1f}km/h\"\n        )\n\n    print(\"\\n\")\n    print(\"=\" * 75)\n    print(\"          天気予報の取得が完了しました\")\n    print(\"=\" * 75)\n\nexcept Exception as e:\n    print(\"エラーが発生しました。\")\n    print(\"内容：\", e)\n"
   }
  ]
 },
 "py18": {
  "label": "関数の練習",
  "items": [
   {
    "name": "小さな関数を組み合わせる",
    "code": "def take_train():\n    print(\"電車に乗ります\")\n\ndef hurry():\n    print(\"急いで歩きます\")\n\ndef stroll():\n    print(\"ゆっくり歩きます\")\n\nprint(\"出かけます\")\nstroll()\ntake_train()\nhurry()\nhurry()\nprint(\"帰ってきました\")"
   },
   {
    "name": "最大・最小・平均を返す関数",
    "code": "def analyze_points(math_score, language_score, science_score, society_score, english_score=None, *others):\n    points = [math_score, language_score, science_score, society_score]\n    if english_score is not None:\n        points.append(english_score)\n    points.extend(others)\n    return [max(points), min(points), sum(points) / len(points)]\n\nprint(analyze_points(82, 76, 91, 68, 88, 73))"
   },
   {
    "name": "割り勘を100円単位で計算する",
    "code": "total_amount = 12750\nmember_count = 6\nshare = total_amount / member_count\nrounded_share = int(share // 100 * 100)\nif share > rounded_share:\n    rounded_share += 100\norganizer_share = total_amount - rounded_share * (member_count - 1)\nprint(\"一人あたり:\", rounded_share, \"円\")\nprint(\"幹事:\", organizer_share, \"円\")"
   },
   {
    "name": "うるう年を判定する関数",
    "code": "def is_leap(year):\n    return year % 400 == 0 or (year % 4 == 0 and year % 100 != 0)\n\nfor year in [2028, 2030, 2100, 2400]:\n    print(year, \"年はうるう年:\", is_leap(year))"
   },
   {
    "name": "割り勘を関数に分ける",
    "code": "def calculate_shares(total_amount, member_count=2):\n    share = total_amount / member_count\n    rounded_share = int(share // 100 * 100)\n    if share > rounded_share:\n        rounded_share += 100\n    organizer_share = total_amount - rounded_share * (member_count - 1)\n    return [rounded_share, organizer_share]\n\ndef show_shares(share, organizer_share, member_count=2):\n    print(\"一人あたり:\", share, \"円（\", member_count, \"人）\")\n    print(\"幹事:\", organizer_share, \"円\")\n\nshare, organizer_share = calculate_shares(9840, 5)\nshow_shares(share, organizer_share, 5)"
   }
  ]
 },
 "py19": {
  "label": "オブジェクトと参照の練習",
  "items": [
   {
    "name": "クラスからグローバル変数を読む",
    "code": "language = \"Python\"\nnumbers = [2, 4, 6]\n\nclass Greeter:\n    def hello(self):\n        print(\"Hello, \" + language)\n\ngreeter = Greeter()\ngreeter.hello()\nprint(numbers)"
   },
   {
    "name": "等しいリストと同一のリスト",
    "code": "first = [\"MNO\"]\nsecond = [\"MNO\"]\nprint(\"内容が等しい:\", first[0] == second[0])\nprint(\"同じリスト:\", first is second)\nsecond = first\nsecond[0] = \"PQR\"\nprint(\"firstの中身:\", first[0])"
   },
   {
    "name": "辞書を関数で書き換える",
    "code": "def celebrate(member):\n    print(\"ようこそ、\" + member[\"name\"] + \"さん\")\n    member[\"age\"] += 1\n    print(\"来年は\", member[\"age\"], \"歳ですね\")\n\nmember = {\"name\": \"アキ\", \"age\": 27}\ncelebrate(member)\nprint(member[\"name\"], \"さんの年齢データ:\", member[\"age\"])"
   }
  ]
 },
 "py20": {
  "label": "モジュールとファイルの練習",
  "items": [
   {
    "name": "読み込み中に閉じてしまう（エラーを探す）",
    "code": "import io\n\nsource = io.StringIO(\"一行目\\n二行目\\n三行目\\n\")\nfor line in source:\n    print(line.strip())\n    source.close()"
   },
   {
    "name": "三つの数から最大値を選ぶ",
    "code": "sample_values = [42, 87, 65]\nnumbers = []\nfor value in sample_values:\n    numbers.append(value)\nprint(\"最大値:\", max(numbers))"
   },
   {
    "name": "roundで桁数を変える",
    "code": "value = 2.7182818\nprint(round(value))\nfor digits in range(1, 5):\n    print(round(value, digits))"
   },
   {
    "name": "テキストを写し取る模型",
    "code": "import io\n\nsource = io.StringIO(\"春の記録\\n夏の記録\\n秋の記録\\n\")\ndestination = io.StringIO()\nfor line in source:\n    destination.write(line)\nprint(destination.getvalue())"
   },
   {
    "name": "三桁の数を当てるゲーム",
    "code": "from random import Random\n\nrng = Random(12)\nsecret = [rng.randint(0, 9) for _ in range(3)]\nguesses = [[1, 2, 3], [4, 5, 6], secret[:]]\nfor guess in guesses:\n    hits = 0\n    blows = 0\n    for index in range(3):\n        if guess[index] == secret[index]:\n            hits += 1\n        elif guess[index] in secret:\n            blows += 1\n    print(guess, \"ヒット\", hits, \"ボール\", blows)\n    if hits == 3:\n        print(\"正解です\")\n        break"
   }
  ]
 },
 "py21": {
  "label": "例外処理",
  "items": [
   {
    "name": "未定義の変数を使う（エラーを探す）",
    "code": "def multiply_by_rate(value):\n    result = value * rate\n    print(result)\n\ndef prepare_total(left, right):\n    total = left + right\n    multiply_by_rate(total)\n\nprepare_total(14, 26)"
   },
   {
    "name": "0で割ってしまう（エラーを探す）",
    "code": "total_fee = 3600\nmember_count = 0\nprint(\"一人あたり\", total_fee / member_count, \"円です\")\nprint(\"終わります\")"
   },
   {
    "name": "ValueErrorを捕まえる",
    "code": "fee_text = \"三千円\"\nmember_count = 4\ntry:\n    total_fee = int(fee_text)\n    print(\"一人あたり\", total_fee / member_count, \"円です\")\nexcept ValueError:\n    print(\"料金は整数で入力してください\")\nprint(\"終わります\")"
   },
   {
    "name": "二種類の例外を分けて捕まえる",
    "code": "fee_text = \"4800\"\nmember_count = 0\ntry:\n    total_fee = int(fee_text)\n    print(\"一人あたり\", total_fee / member_count, \"円です\")\nexcept ValueError:\n    print(\"料金は整数で入力してください\")\nexcept ZeroDivisionError:\n    print(\"人数に0は使えません\")\nprint(\"終わります\")"
   },
   {
    "name": "例外をまとめて捕まえる",
    "code": "fee_text = \"不明\"\nmember_count = 3\ntry:\n    total_fee = int(fee_text)\n    print(\"一人あたり\", total_fee / member_count, \"円です\")\nexcept Exception:\n    print(\"料金と人数を確認してください\")\nprint(\"終わります\")"
   }
  ]
 },
 "py22": {
  "label": "プログラムの組み立て",
  "items": [
   {
    "name": "関数から別の関数を呼ぶ",
    "code": "def start_tour():\n    print(\"案内を始めます\")\n    show_map()\n    show_schedule()\n\ndef show_map():\n    print(\"地図を表示します\")\n\ndef show_schedule():\n    print(\"予定を表示します\")\n\nstart_tour()"
   },
   {
    "name": "main関数を中心に組み立てる",
    "code": "def main():\n    print(\"*** 星空探検隊 ***\")\n    print(\"準備ができました\")\n\nif __name__ == \"__main__\":\n    main()"
   },
   {
    "name": "関数の中身が空になっている（エラーを探す）",
    "code": "def explore_cave():\n\ndef enter_forest():\n    explore_cave()\n\ndef main():\n    enter_forest()\n\nmain()"
   },
   {
    "name": "辞書でキャラクターを表す",
    "code": "sprite = {\n    \"name\": \"しずく精霊\",\n    \"hp\": 86,\n    \"max_hp\": 120,\n    \"element\": \"水\",\n    \"attack\": 14,\n    \"defense\": 6,\n}\nprint(sprite[\"name\"], \"HP\", sprite[\"hp\"], \"/\", sprite[\"max_hp\"])"
   },
   {
    "name": "辞書に属性アクセスする（エラーを探す）",
    "code": "def show_name(character):\n    print(character.name)\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)"
   },
   {
    "name": "属性と記号の対応表",
    "code": "ELEMENT_MARKS = {\n    \"火\": \"*\",\n    \"水\": \"~\",\n    \"風\": \"@\",\n    \"土\": \"#\",\n    \"光\": \"+\",\n    \"無\": \" \",\n}\nfor element, mark in ELEMENT_MARKS.items():\n    print(element, mark)"
   },
   {
    "name": "未定義の記号を使う（エラーを探す）",
    "code": "ELEMENT_MARKS = {\"火\": \"*\", \"水\": \"~\", \"風\": \"@\"}\n\ndef show_name(character):\n    print(f\"{mark}{character['name']}{mark}\")\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)"
   },
   {
    "name": "未定義の色と記号を使う（エラーを探す）",
    "code": "ELEMENT_MARKS = {\"火\": \"*\", \"水\": \"~\", \"風\": \"@\"}\nELEMENT_COLORS = {\"火\": 31, \"水\": 34, \"風\": 32}\n\ndef show_name(character):\n    print(f\"\\033[{color}m{mark}{character['name']}{mark}\\033[0m\")\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)"
   },
   {
    "name": "仲間の情報を辞書にまとめる",
    "code": "def organize_team(leader_name, companions):\n    total_hp = sum(member[\"hp\"] for member in companions)\n    average_defense = sum(member[\"defense\"] for member in companions) / len(companions)\n    return {\n        \"leader\": leader_name,\n        \"members\": companions,\n        \"total_hp\": total_hp,\n        \"average_defense\": average_defense,\n    }\n\nteam = organize_team(\"ユキ\", [\n    {\"name\": \"しずく精霊\", \"hp\": 86, \"defense\": 6},\n    {\"name\": \"こだま鳥\", \"hp\": 64, \"defense\": 4},\n])\nprint(team[\"leader\"], team[\"total_hp\"], team[\"average_defense\"])"
   },
   {
    "name": "乱数の範囲を指定する",
    "code": "import random\n\nrng = random.Random(2026)\nprint(round(rng.uniform(-5, 5), 3))"
   }
  ]
 },
 "py23": {
  "label": "型変換と文字列の応用",
  "items": [
   {
    "name": "文字列から数値への変換と計算",
    "code": "# カフェの注文メモの文字列を数値に変えて合計を出す\nprice_text = \"480\"\ncount_text = \"3\"\nprice = int(price_text)\ncount = int(count_text)\ntotal = price * count\nprint(f\"単価{price}円 × {count}個 = {total}円\")\nrate_text = \"0.08\"\ntax = int(total * float(rate_text))\nprint(f\"消費税の目安: {tax}円\")"
   },
   {
    "name": "f文字列で表をそろえる",
    "code": "# 園芸用品の在庫表を桁そろえして表示する\nitems = [(\"種\", 12), (\"肥料\", 5), (\"鉢\", 23)]\nfor item_name, stock in items:\n    print(f\"{item_name:<6} 在庫 {stock:>3} 点\")\nprint(f\"{'合計':<6} 在庫 {sum(stock for _, stock in items):>3} 点\")"
   },
   {
    "name": "文字列メソッドで整形する",
    "code": "# 図書カードの表記ゆれをそろえる\nraw_title = \"  星空  列車 の 旅  \"\nclean_title = \" \".join(raw_title.split())\nprint(clean_title)\nprint(clean_title.replace(\" \", \"\"))\nprint(clean_title.startswith(\"星空\"))\nprint(clean_title.count(\"の\"))"
   },
   {
    "name": "スライスで部分を取り出す",
    "code": "# 旅行の日程コードから月と日を取り出す\ncode = \"TRIP-2026-0815-KYOTO\"\nyear = code[5:9]\nmonth = code[10:12]\nday = code[12:14]\nplace = code[-5:]\nprint(f\"{year}年{month}月{day}日 行き先:{place}\")\nprint(code[::-1])"
   },
   {
    "name": "数値の書式指定",
    "code": "# スポーツの記録を小数と桁区切りで表示する\ndistance = 42195\ntime_hour = 3.25\nspeed = distance / 1000 / time_hour\nprint(f\"距離: {distance:,} m\")\nprint(f\"平均速度: {speed:.2f} km/h\")\nprint(f\"達成率: {0.875:.1%}\")"
   },
   {
    "name": "分割と結合で住所を扱う",
    "code": "# 配送先メモを分割して並べ替える\naddress = \"栃木県,大田原市,中央町\"\nparts = address.split(\",\")\nprint(parts)\nprint(\" / \".join(parts))\nprint(\"-\".join(reversed(parts)))"
   },
   {
    "name": "真偽値と型の確認",
    "code": "# 天気データの型を確認しながら変換する\nvalues = [\"25\", 25, 25.0, True]\nfor value in values:\n    print(value, type(value).__name__)\nprint(bool(\"\"), bool(\"晴れ\"))\nprint(str(25) + \"度\")"
   },
   {
    "name": "文字列の検索と置換",
    "code": "# 料理レシピの材料名を置き換える\nrecipe = \"玉ねぎを炒め、玉ねぎに塩をふる\"\nprint(recipe.find(\"塩\"))\nprint(recipe.replace(\"玉ねぎ\", \"長ねぎ\"))\nprint(\"塩\" in recipe)\nprint(recipe.endswith(\"ふる\"))"
   }
  ]
 },
 "py24": {
  "label": "コレクション活用の参考例",
  "items": [
   {
    "name": "リスト内包表記で絞り込む",
    "code": "# 音楽の再生時間から短い曲だけを選ぶ\ndurations = [182, 245, 197, 310, 165]\nshort_songs = [sec for sec in durations if sec < 200]\nminutes = [round(sec / 60, 1) for sec in durations]\nprint(short_songs)\nprint(minutes)"
   },
   {
    "name": "辞書で集計する",
    "code": "# 学校の係希望を数える\nwishes = [\"図書\", \"放送\", \"図書\", \"保健\", \"放送\", \"図書\"]\ncounts = {}\nfor wish in wishes:\n    counts[wish] = counts.get(wish, 0) + 1\nprint(counts)\nprint(max(counts, key=counts.get))"
   },
   {
    "name": "集合で重なりを調べる",
    "code": "# 旅行の持ち物リストの共通点と不足を調べる\nmy_items = {\"傘\", \"地図\", \"水筒\", \"帽子\"}\nfriend_items = {\"地図\", \"カメラ\", \"水筒\"}\nprint(\"共通:\", sorted(my_items & friend_items))\nprint(\"自分だけ:\", sorted(my_items - friend_items))\nprint(\"全部:\", sorted(my_items | friend_items))"
   },
   {
    "name": "ソートのkeyを使う",
    "code": "# 店の商品を価格と名前で並べ替える\nproducts = [(\"パン\", 180), (\"牛乳\", 220), (\"卵\", 260), (\"米\", 980)]\nby_price = sorted(products, key=lambda item: item[1])\nby_name = sorted(products, key=lambda item: item[0])\nprint(by_price)\nprint(by_name)"
   },
   {
    "name": "Counterで頻度を数える",
    "code": "# 天気の記録から多い天気を調べる\nfrom collections import Counter\nweather_log = [\"晴れ\", \"曇り\", \"晴れ\", \"雨\", \"晴れ\", \"曇り\"]\ncounter = Counter(weather_log)\nprint(counter)\nprint(counter.most_common(2))"
   },
   {
    "name": "辞書内包表記とitems",
    "code": "# 交通料金を往復分に換算する\nfares = {\"バス\": 210, \"電車\": 340, \"船\": 600}\nround_trip = {name: fare * 2 for name, fare in fares.items()}\nfor name, fare in round_trip.items():\n    print(name, fare, \"円\")"
   },
   {
    "name": "タプルのアンパックとzip",
    "code": "# スポーツ大会の選手と記録を組み合わせる\nplayers = [\"葵\", \"凛\", \"空\"]\nscores = [88, 92, 85]\nfor player, score in zip(players, scores):\n    print(f\"{player}: {score}点\")\nbest_player, best_score = max(zip(players, scores), key=lambda pair: pair[1])\nprint(\"最高:\", best_player, best_score)"
   },
   {
    "name": "defaultdictでグループ化",
    "code": "# 園芸の植物を季節ごとにまとめる\nfrom collections import defaultdict\nplants = [(\"春\", \"チューリップ\"), (\"夏\", \"ひまわり\"), (\"春\", \"桜\"), (\"秋\", \"コスモス\")]\ngroups = defaultdict(list)\nfor season, plant_name in plants:\n    groups[season].append(plant_name)\nfor season in sorted(groups):\n    print(season, groups[season])"
   }
  ]
 },
 "py25": {
  "label": "関数とクラス",
  "items": [
   {
    "name": "デフォルト引数とキーワード引数",
    "code": "# カフェの注文文を作る関数\ndef make_order(drink, size=\"M\", sugar=True):\n    sugar_text = \"砂糖あり\" if sugar else \"砂糖なし\"\n    return f\"{drink} {size}サイズ {sugar_text}\"\nprint(make_order(\"紅茶\"))\nprint(make_order(\"コーヒー\", size=\"L\", sugar=False))"
   },
   {
    "name": "可変長引数で合計する",
    "code": "# 買い物の金額をいくつでも受け取る\ndef total_price(*prices, tax_rate=0.1):\n    subtotal = sum(prices)\n    return int(subtotal * (1 + tax_rate))\nprint(total_price(300, 450, 200))\nprint(total_price(1000, tax_rate=0.08))"
   },
   {
    "name": "キーワード可変長引数",
    "code": "# 旅行プランの条件を表示する\ndef show_plan(place, **options):\n    print(\"行き先:\", place)\n    for key, value in options.items():\n        print(f\"  {key}: {value}\")\nshow_plan(\"日光\", days=2, hotel=\"温泉宿\", meal=\"朝食付き\")"
   },
   {
    "name": "デコレータ入門",
    "code": "# 関数の開始と終了を表示するデコレータ\ndef announce(func):\n    def wrapper(*args, **kwargs):\n        print(\"開始\")\n        result = func(*args, **kwargs)\n        print(\"終了\")\n        return result\n    return wrapper\n@announce\ndef bake_bread(minutes):\n    print(f\"パンを{minutes}分焼く\")\n    return \"焼き上がり\"\nprint(bake_bread(25))"
   },
   {
    "name": "クラスの基本とメソッド",
    "code": "# 図書の貸出を管理するクラス\nclass Book:\n    def __init__(self, title, pages):\n        self.title = title\n        self.pages = pages\n        self.is_lent = False\n    def lend(self):\n        self.is_lent = True\n        return f\"{self.title}を貸し出しました\"\nbook = Book(\"星空ガイド\", 180)\nprint(book.lend())\nprint(book.title, book.pages, book.is_lent)"
   },
   {
    "name": "継承で種類を分ける",
    "code": "# 交通手段を継承で表す\nclass Vehicle:\n    def __init__(self, name, speed):\n        self.name = name\n        self.speed = speed\n    def describe(self):\n        return f\"{self.name} 時速{self.speed}km\"\nclass Bicycle(Vehicle):\n    def describe(self):\n        return super().describe() + \" ペダルで進む\"\nprint(Vehicle(\"バス\", 40).describe())\nprint(Bicycle(\"自転車\", 15).describe())"
   },
   {
    "name": "特殊メソッド__str__と__len__",
    "code": "# 音楽プレイリストを文字列と長さで表す\nclass Playlist:\n    def __init__(self, title, songs):\n        self.title = title\n        self.songs = songs\n    def __str__(self):\n        return f\"{self.title}（{len(self.songs)}曲）\"\n    def __len__(self):\n        return len(self.songs)\nplaylist = Playlist(\"朝の曲\", [\"空\", \"風\", \"光\"])\nprint(playlist)\nprint(len(playlist))"
   },
   {
    "name": "dataclassでデータをまとめる",
    "code": "# 天気観測データをdataclassで表す\nfrom dataclasses import dataclass\n@dataclass\nclass WeatherRecord:\n    city: str\n    temperature: float\n    condition: str\n    def summary(self):\n        return f\"{self.city} {self.temperature}度 {self.condition}\"\nrecord = WeatherRecord(\"大田原\", 24.5, \"晴れ\")\nprint(record)\nprint(record.summary())"
   },
   {
    "name": "クラス変数とインスタンス変数",
    "code": "# 学校のクラスで共通の値と個別の値を分ける\nclass Student:\n    school_name = \"さくら学園\"\n    def __init__(self, name, grade):\n        self.name = name\n        self.grade = grade\nstudent_a = Student(\"葵\", 2)\nstudent_b = Student(\"凛\", 3)\nprint(student_a.school_name, student_a.name, student_a.grade)\nprint(student_b.school_name, student_b.name, student_b.grade)"
   },
   {
    "name": "プロパティで値を守る",
    "code": "# 園芸の水やり量を範囲内に保つ\nclass PlantPot:\n    def __init__(self, water_ml):\n        self._water_ml = 0\n        self.water_ml = water_ml\n    @property\n    def water_ml(self):\n        return self._water_ml\n    @water_ml.setter\n    def water_ml(self, value):\n        self._water_ml = max(0, min(value, 1000))\npot = PlantPot(1500)\nprint(pot.water_ml)\npot.water_ml = 300\nprint(pot.water_ml)"
   }
  ]
 },
 "py26": {
  "label": "例外処理と安全な書き方",
  "items": [
   {
    "name": "try-exceptで変換失敗を扱う",
    "code": "# 店の価格入力の失敗を安全に扱う\nprice_texts = [\"500\", \"abc\", \"800\"]\nfor text in price_texts:\n    try:\n        price = int(text)\n        print(text, \"->\", price, \"円\")\n    except ValueError:\n        print(text, \"-> 数値ではありません\")"
   },
   {
    "name": "ゼロ除算を避ける",
    "code": "# スポーツの平均得点を安全に計算する\ndef average_score(total, games):\n    try:\n        return total / games\n    except ZeroDivisionError:\n        return 0.0\nprint(average_score(240, 3))\nprint(average_score(0, 0))"
   },
   {
    "name": "elseとfinally",
    "code": "# 料理の分量計算で後始末を必ず行う\ndef divide_amount(amount, people):\n    try:\n        result = amount / people\n    except ZeroDivisionError:\n        print(\"人数が0です\")\n    else:\n        print(f\"1人分: {result:.0f}g\")\n    finally:\n        print(\"計算おわり\")\ndivide_amount(600, 4)\ndivide_amount(600, 0)"
   },
   {
    "name": "辞書のキー不足に備える",
    "code": "# 図書の棚番号を安全に取り出す\nshelves = {\"小説\": 3, \"科学\": 5}\nfor category in [\"小説\", \"歴史\"]:\n    shelf = shelves.get(category, \"未登録\")\n    print(category, shelf)\ntry:\n    print(shelves[\"歴史\"])\nexcept KeyError as error:\n    print(\"見つかりません:\", error)"
   },
   {
    "name": "raiseで不正な値を知らせる",
    "code": "# 旅行の日数が不正なら例外を出す\ndef check_days(days):\n    if days <= 0:\n        raise ValueError(\"日数は1以上にしてください\")\n    return f\"{days}日間の旅行\"\nprint(check_days(3))\ntry:\n    print(check_days(0))\nexcept ValueError as error:\n    print(\"エラー:\", error)"
   }
  ]
 },
 "py27": {
  "label": "アルゴリズム入門",
  "items": [
   {
    "name": "線形探索",
    "code": "# 音楽リストから曲名を順に探す\ndef linear_search(items, target):\n    for index, item in enumerate(items):\n        if item == target:\n            return index\n    return -1\nsongs = [\"空\", \"風\", \"光\", \"海\"]\nprint(linear_search(songs, \"光\"))\nprint(linear_search(songs, \"山\"))"
   },
   {
    "name": "二分探索",
    "code": "# 並んだ価格表から目的の価格を探す\ndef binary_search(values, target):\n    low = 0\n    high = len(values) - 1\n    while low <= high:\n        middle = (low + high) // 2\n        if values[middle] == target:\n            return middle\n        if values[middle] < target:\n            low = middle + 1\n        else:\n            high = middle - 1\n    return -1\nprices = [100, 250, 400, 600, 900]\nprint(binary_search(prices, 600))\nprint(binary_search(prices, 500))"
   },
   {
    "name": "バブルソート",
    "code": "# スポーツの記録を隣同士の交換で並べる\ndef bubble_sort(values):\n    result = values[:]\n    for end in range(len(result) - 1, 0, -1):\n        for index in range(end):\n            if result[index] > result[index + 1]:\n                result[index], result[index + 1] = result[index + 1], result[index]\n    return result\nprint(bubble_sort([85, 92, 78, 90]))"
   },
   {
    "name": "選択ソート",
    "code": "# 天気の気温から最小値を選んで並べる\ndef selection_sort(values):\n    result = values[:]\n    for start in range(len(result)):\n        min_index = start\n        for index in range(start + 1, len(result)):\n            if result[index] < result[min_index]:\n                min_index = index\n        result[start], result[min_index] = result[min_index], result[start]\n    return result\nprint(selection_sort([24, 19, 28, 21]))"
   },
   {
    "name": "挿入ソート",
    "code": "# 料理の待ち時間を差し込みながら並べる\ndef insertion_sort(values):\n    result = values[:]\n    for index in range(1, len(result)):\n        key_value = result[index]\n        position = index - 1\n        while position >= 0 and result[position] > key_value:\n            result[position + 1] = result[position]\n            position -= 1\n        result[position + 1] = key_value\n    return result\nprint(insertion_sort([30, 10, 25, 15]))"
   },
   {
    "name": "再帰で階乗を求める",
    "code": "# 園芸の並べ方の数を階乗で求める\ndef factorial(number):\n    if number <= 1:\n        return 1\n    return number * factorial(number - 1)\nfor count in range(1, 7):\n    print(count, factorial(count))"
   },
   {
    "name": "再帰でフィボナッチ数列",
    "code": "# 植物の枝分かれをイメージした数列を作る\ndef fibonacci(number):\n    if number < 2:\n        return number\n    return fibonacci(number - 1) + fibonacci(number - 2)\nsequence = [fibonacci(index) for index in range(10)]\nprint(sequence)"
   },
   {
    "name": "スタックの動き",
    "code": "# ブラウザの戻る履歴をスタックで表す\nhistory = []\nhistory.append(\"トップ\")\nhistory.append(\"旅行\")\nhistory.append(\"宿\")\nprint(\"現在:\", history[-1])\nprint(\"戻る:\", history.pop())\nprint(\"現在:\", history[-1])\nprint(history)"
   },
   {
    "name": "キューの動き",
    "code": "# 店の受付順をキューで表す\nfrom collections import deque\nqueue = deque([\"葵\", \"凛\", \"空\"])\nqueue.append(\"海\")\nwhile queue:\n    print(\"案内:\", queue.popleft())\nprint(\"待ち人数:\", len(queue))"
   },
   {
    "name": "連結リストの基本",
    "code": "# 交通の停留所を連結リストでつなぐ\nclass Node:\n    def __init__(self, value, next_node=None):\n        self.value = value\n        self.next_node = next_node\nhead = Node(\"駅\", Node(\"公園\", Node(\"学校\")))\ncurrent = head\nwhile current is not None:\n    print(current.value)\n    current = current.next_node"
   },
   {
    "name": "二分木の走査",
    "code": "# 学校の組織図を木としてたどる\nclass TreeNode:\n    def __init__(self, value, left=None, right=None):\n        self.value = value\n        self.left = left\n        self.right = right\ndef inorder(node):\n    if node is None:\n        return []\n    return inorder(node.left) + [node.value] + inorder(node.right)\nroot = TreeNode(4, TreeNode(2, TreeNode(1), TreeNode(3)), TreeNode(6))\nprint(inorder(root))"
   },
   {
    "name": "ユークリッドの互除法",
    "code": "# 料理の分量を約分するための最大公約数\ndef greatest_common_divisor(first, second):\n    while second != 0:\n        first, second = second, first % second\n    return first\nprint(greatest_common_divisor(48, 36))\nprint(greatest_common_divisor(17, 5))"
   }
  ]
 },
 "py28": {
  "label": "実用処理",
  "items": [
   {
    "name": "テキストファイルの読み書き",
    "code": "# 日記メモを一時ファイルに書いて読み戻す\nimport tempfile\nimport os\nwith tempfile.NamedTemporaryFile(mode=\"w\", encoding=\"utf-8\", delete=False, suffix=\".txt\") as file_obj:\n    file_obj.write(\"今日は晴れ\\n散歩をした\\n\")\n    file_path = file_obj.name\nwith open(file_path, encoding=\"utf-8\") as file_obj:\n    print(file_obj.read(), end=\"\")\nos.remove(file_path)"
   },
   {
    "name": "CSVの読み書き",
    "code": "# 店の売上をCSV文字列として扱う\nimport csv\nimport io\noutput = io.StringIO()\nwriter = csv.writer(output)\nwriter.writerow([\"商品\", \"個数\"])\nwriter.writerow([\"パン\", 12])\nwriter.writerow([\"牛乳\", 8])\nprint(output.getvalue(), end=\"\")\nrows = list(csv.DictReader(io.StringIO(output.getvalue())))\nprint(rows)"
   },
   {
    "name": "JSONの変換",
    "code": "# 旅行プランをJSON文字列に変換する\nimport json\nplan = {\"place\": \"日光\", \"days\": 2, \"items\": [\"傘\", \"地図\"]}\ntext = json.dumps(plan, ensure_ascii=False)\nprint(text)\nrestored = json.loads(text)\nprint(restored[\"place\"], restored[\"days\"])"
   },
   {
    "name": "日時の計算",
    "code": "# 図書の返却日を計算する\nfrom datetime import date, timedelta\nborrowed = date(2026, 12, 16)\ndue_date = borrowed + timedelta(days=14)\nprint(\"借りた日:\", borrowed.isoformat())\nprint(\"返却期限:\", due_date.isoformat())\nprint(\"曜日番号:\", due_date.weekday())"
   },
   {
    "name": "正規表現で電話番号を探す",
    "code": "# 連絡メモから電話番号らしい部分を取り出す\nimport re\nmemo = \"連絡先は090-1234-5678、予備は0287-12-3456です\"\nnumbers = re.findall(r\"\\d{2,4}-\\d{2,4}-\\d{4}\", memo)\nprint(numbers)\nprint(re.sub(r\"\\d\", \"*\", memo))"
   },
   {
    "name": "pathlibでパスを扱う",
    "code": "# 音楽ファイルのパスから名前と拡張子を取り出す\nfrom pathlib import Path\npath = Path(\"music\") / \"morning\" / \"song.mp3\"\nprint(path)\nprint(path.name)\nprint(path.stem)\nprint(path.suffix)\nprint(path.parent)"
   },
   {
    "name": "文字列の日時を解析する",
    "code": "# 天気記録の日付文字列を日付に変える\nfrom datetime import datetime\ntext = \"2026/12/16 09:30\"\nmoment = datetime.strptime(text, \"%Y/%m/%d %H:%M\")\nprint(moment.year, moment.month, moment.day)\nprint(moment.strftime(\"%Y年%m月%d日\"))"
   }
  ]
 },
 "py29": {
  "label": "実用計算：電卓・進数・分数・単位",
  "items": [
   {
    "name": "括弧つき四則演算パーサ電卓",
    "code": "# 式を字句に分け、優先順位どおり再帰下降で計算する電卓\nexpr=\"(12+3*4)/6-2**3+10%3\"\ntokens=[]; i=0\nwhile i<len(expr):\n    if expr[i].isdigit():\n        j=i\n        while j<len(expr) and (expr[j].isdigit() or expr[j]==\".\"): j+=1\n        tokens.append(float(expr[i:j])); i=j\n    elif expr.startswith(\"**\",i): tokens.append(\"**\"); i+=2\n    else: tokens.append(expr[i]); i+=1\npos=0\ndef peek(): return tokens[pos] if pos<len(tokens) else None\ndef eat(t=None):\n    global pos; v=tokens[pos]; pos+=1; return v\ndef parse_expr():\n    v=parse_term()\n    while peek() in (\"+\",\"-\"):\n        op=eat(); r=parse_term(); v=v+r if op==\"+\" else v-r\n    return v\ndef parse_term():\n    v=parse_pow()\n    while peek() in (\"*\",\"/\",\"%\"):\n        op=eat(); r=parse_pow(); v=v*r if op==\"*\" else v/r if op==\"/\" else v%r\n    return v\ndef parse_pow():\n    v=parse_atom()\n    if peek()==\"**\": eat(); v=v**parse_pow()\n    return v\ndef parse_atom():\n    if peek()==\"(\": eat(); v=parse_expr(); eat(); return v\n    if peek()==\"-\": eat(); return -parse_atom()\n    return eat()\nprint(\"式:\",expr); print(\"字句:\",tokens); print(\"答え:\",parse_expr())"
   },
   {
    "name": "度・ラジアン切替つき関数電卓",
    "code": "import math\n# 角度の単位を明示して三角関数・対数・根号をまとめて計算\nangles=[0,30,45,60,90]\nprint(\"角度  sin    cos    tan\")\nfor d in angles:\n    r=math.radians(d)\n    tan=\"  -  \" if d==90 else f\"{math.tan(r):.4f}\"\n    print(f\"{d:3}° {math.sin(r):.4f} {math.cos(r):.4f} {tan}\")\nfor x in [2,10,100]:\n    print(f\"log10({x})={math.log10(x):.4f}  ln({x})={math.log(x):.4f}  √{x}={math.sqrt(x):.4f}\")\nprint(\"逆三角: asin(0.5)=\",math.degrees(math.asin(0.5)),\"度\")\nprint(\"e^2=\",round(math.e**2,4),\" 2^0.5=\",round(2**0.5,4))"
   },
   {
    "name": "分数の四則・約分・帯分数電卓",
    "code": "from math import gcd\ndef norm(n,d):\n    if d<0: n,d=-n,-d\n    g=gcd(abs(n),d); return n//g,d//g\ndef show(label,n,d):\n    n,d=norm(n,d); whole,rem=divmod(abs(n),d)\n    sign=\"-\" if n<0 else \"\"\n    print(f\"{label}: {n}/{d} = {sign}{whole}と{rem}/{d} = {n/d:.4f}\")\na,b=(3,4),(5,6)\nshow(\"3/4 + 5/6\",a[0]*b[1]+b[0]*a[1],a[1]*b[1])\nshow(\"3/4 - 5/6\",a[0]*b[1]-b[0]*a[1],a[1]*b[1])\nshow(\"3/4 × 5/6\",a[0]*b[0],a[1]*b[1])\nshow(\"3/4 ÷ 5/6\",a[0]*b[1],a[1]*b[0])\nshow(\"約分 48/180\",48,180)\n# 通分した姿も見せる\nprint(\"通分: 3/4=9/12, 5/6=10/12 → 和は19/12\")"
   },
   {
    "name": "小数から分数へ連分数で近似",
    "code": "# 円周率のような小数を、誤差の小さい分数で近似していく\nx=3.1415926535\na=[]; v=x\nfor _ in range(6):\n    n=int(v); a.append(n); frac=v-n\n    if frac<1e-9: break\n    v=1/frac\nprint(\"連分数の項:\",a)\np0,p1=0,1; q0,q1=1,0\nfor n in a:\n    p0,p1=p1,n*p1+p0; q0,q1=q1,n*q1+q0\n    print(f\"近似 {p1}/{q1} = {p1/q1:.8f}  誤差 {abs(x-p1/q1):.2e}\")\nprint(\"22/7より355/113が桁違いに近いことが分かる\")"
   },
   {
    "name": "割引・税込・値上げ率の逆算電卓",
    "code": "price=12800; tax=0.10; off=0.30\ntaxed=price*(1+tax); sale=taxed*(1-off)\nprint(f\"本体 {price:,}円 → 税込 {taxed:,.0f}円 → 30%引き {sale:,.0f}円\")\nprint(f\"税込表示から本体を逆算: {taxed:,.0f} ÷ 1.10 = {taxed/1.10:,.0f}円\")\nold,new=980,1176\nprint(f\"{old}円→{new}円 は {(new/old-1)*100:.1f}% の値上げ\")\nprint(f\"元に戻すには {(1-old/new)*100:.1f}% 引きが必要（20%引きでは戻らない）\")\nfor rate in [0.05,0.08,0.10]:\n    print(f\"税率{rate*100:.0f}%なら税込 {price*(1+rate):,.0f}円\")"
   },
   {
    "name": "2進・8進・16進の変換過程表示",
    "code": "n=173\nfor base,label in [(2,\"2進\"),(8,\"8進\"),(16,\"16進\")]:\n    digits=\"0123456789ABCDEF\"; v=n; steps=[]; out=\"\"\n    while v>0:\n        steps.append(f\"{v}÷{base}={v//base} 余り{digits[v%base]}\")\n        out=digits[v%base]+out; v//=base\n    print(label,\":\",\" → \".join(steps),\"⇒\",out)\nprint(\"検算 10101101(2) =\",int(\"10101101\",2))\nprint(\"検算 AD(16) =\",int(\"AD\",16),\" 255(8) =\",int(\"255\",8))\nprint(\"255の各表記:\",bin(255),oct(255),hex(255))"
   },
   {
    "name": "2進数全加算器のビットごと計算",
    "code": "# CPUの加算器と同じく、繰り上がりを1ビットずつ伝える\na,b=0b101101,0b011011\nprint(f\"  {a:06b} ({a})\\n+ {b:06b} ({b})\")\ncarry=0; result=0\nfor i in range(7):\n    abit=(a>>i)&1; bbit=(b>>i)&1\n    s=abit^bbit^carry; new_carry=(abit&bbit)|(carry&(abit^bbit))\n    print(f\"bit{i}: {abit}+{bbit}+繰上{carry} → 和{s} 次の繰上{new_carry}\")\n    result|=s<<i; carry=new_carry\nprint(f\"結果 {result:07b} = {result}  検算 {a}+{b}={a+b}\")"
   },
   {
    "name": "ビットマスクで権限フラグを操作",
    "code": "# ファイル権限 rwxr-xr-x をビット演算で読み書きする\nperm=0o755\nnames=[(\"所有者\",6),(\"グループ\",3),(\"その他\",0)]\ndef show(p):\n    s=\"\"\n    for _,shift in names:\n        bits=(p>>shift)&0b111\n        s+=\"r\" if bits&4 else \"-\"; s+=\"w\" if bits&2 else \"-\"; s+=\"x\" if bits&1 else \"-\"\n    return s\nprint(oct(perm),show(perm))\nperm2=perm & ~0o022          # グループ・その他の書込みを消す\nprint(\"書込みを消す:\",oct(perm2),show(perm2))\nperm3=perm | 0o200           # 所有者に書込みを足す\nprint(\"所有者に書込み:\",oct(perm3),show(perm3))\nprint(\"その他に実行権限はある?\",bool(perm&0o001))\nprint(\"マスク抽出 所有者ビット:\",bin((perm>>6)&7))"
   },
   {
    "name": "データ容量と転送時間の換算",
    "code": "size_gb=4.7\nbytes_si=size_gb*1000**3; bytes_bin=size_gb*1024**3\nprint(f\"{size_gb}GB(1000進) = {bytes_si:,.0f} バイト\")\nprint(f\"{size_gb}GiB(1024進)= {bytes_bin:,.0f} バイト  差 {(bytes_bin/bytes_si-1)*100:.1f}%\")\nfor mbps in [10,100,1000]:\n    sec=bytes_si*8/(mbps*1e6)\n    print(f\"回線{mbps}Mbpsで送ると約{sec/60:.1f}分（{sec:.0f}秒）\")\nprint(\"1バイト=8ビット。Mbpsはビット、MB/sはバイトで8倍違う\")\nprint(f\"100Mbps = {100/8:.1f} MB/s\")"
   },
   {
    "name": "勤務時間・休憩・残業の時刻計算",
    "code": "def hm(s):\n    h,m=map(int,s.split(\":\")); return h*60+m\nstart,end,break_min=hm(\"9:00\"),hm(\"19:30\"),60\nwork=end-start-break_min\nregular=min(work,8*60); over=max(0,work-regular)\nprint(f\"拘束 {end-start}分 - 休憩{break_min}分 = 実働 {work//60}時間{work%60}分\")\nprint(f\"通常 {regular//60}時間 / 残業 {over//60}時間{over%60}分\")\nwage=1200\npay=regular/60*wage+over/60*wage*1.25\nprint(f\"時給{wage}円・残業1.25倍の仮定では {pay:,.0f}円（計算例）\")\nprint(\"深夜帯22時以降は割増が別にかかる点に注意\")"
   },
   {
    "name": "日付の加算・日数差・曜日計算",
    "code": "from datetime import date,timedelta\nstart=date(2026,12,16)\nfor days in [1,30,100,365]:\n    d=start+timedelta(days=days)\n    print(f\"{days}日後: {d} ({'月火水木金土日'[d.weekday()]}曜日)\")\ndeadline=date(2027,3,31)\nprint(\"年度末まであと\",(deadline-start).days,\"日\")\n# 平日だけ数える\nd=start; weekdays=0\nwhile d<deadline:\n    d+=timedelta(days=1)\n    if d.weekday()<5: weekdays+=1\nprint(\"その間の平日は\",weekdays,\"日（祝日は除いていない）\")"
   },
   {
    "name": "年齢・経過日数・次の誕生日",
    "code": "from datetime import date\nbirth=date(2000,4,15); today=date(2026,12,16)\nage=today.year-birth.year-((today.month,today.day)<(birth.month,birth.day))\nprint(\"満年齢:\",age,\"歳\")\nprint(\"生まれてから\",(today-birth).days,\"日\")\nthis_year=date(today.year,birth.month,birth.day)\nnext_bd=this_year if this_year>today else date(today.year+1,birth.month,birth.day)\nprint(\"次の誕生日:\",next_bd,\"あと\",(next_bd-today).days,\"日\")\nprint(\"10000日記念日:\",birth.fromordinal(birth.toordinal()+10000))"
   },
   {
    "name": "速度・ペース・マイル換算",
    "code": "speed=36  # km/h\nprint(f\"{speed} km/h = {speed*1000/3600:.2f} m/s = {speed/1.609344:.2f} mph\")\npace_min_per_km=60/speed\nprint(f\"1kmあたり {pace_min_per_km:.2f}分 = {int(pace_min_per_km)}分{int(pace_min_per_km%1*60)}秒\")\nfor dist in [5,10,42.195]:\n    t=dist/speed; print(f\"{dist}km は {int(t)}時間{int(t%1*60)}分\")\nrun_pace=5.5  # 分/km\nprint(f\"ラン {run_pace}分/km = {60/run_pace:.2f} km/h、10kmで{run_pace*10:.0f}分\")"
   },
   {
    "name": "燃費・給油量・走行コスト計算",
    "code": "distance=420; fuel_used=28\neconomy=distance/fuel_used\nprint(f\"燃費 {economy:.1f} km/L\")\nprice=168  # 円/L の仮定\nprint(f\"燃料代 {fuel_used*price:,}円、1kmあたり {fuel_used*price/distance:.1f}円\")\ntank=40; remain=9\nprint(f\"満タンまで {tank-remain}L、約 {(tank-remain)*price:,}円\")\nprint(f\"残り{remain}Lで走れる距離 約{remain*economy:.0f}km\")\nfor e in [10,15,20,25]:\n    print(f\"燃費{e}km/Lなら420kmで{420/e:.1f}L・{420/e*price:,.0f}円\")"
   },
   {
    "name": "電力W・電力量kWh・電気代の目安",
    "code": "voltage,current=100,12\npower=voltage*current\nprint(f\"{voltage}V × {current}A = {power}W\")\nhours=5; kwh=power/1000*hours\nunit=31  # 円/kWh の仮定（目安）\nprint(f\"{hours}時間使うと {kwh:.1f}kWh、単価{unit}円仮定で約{kwh*unit:.0f}円\")\nfor name,w in [(\"LED電球\",8),(\"冷蔵庫平均\",40),(\"エアコン\",800),(\"ドライヤー\",1200)]:\n    print(f\"{name} {w}W × 1時間 = {w/1000:.3f}kWh 約{w/1000*unit:.1f}円\")\nprint(\"1500Wを100Vで使うと15A。コンセント容量の目安になる\")"
   },
   {
    "name": "レシピ倍率と計量スプーン換算",
    "code": "recipe={\"小麦粉(g)\":200,\"砂糖(g)\":80,\"牛乳(ml)\":150,\"卵(個)\":2}\nfor scale in [0.5,1,1.5,3]:\n    print(f\"{scale}倍:\",{k:round(v*scale,1) for k,v in recipe.items()})\nprint(\"大さじ1=15ml、小さじ1=5ml、カップ1=200ml\")\nfor tbsp in [1,2,3]:\n    print(f\"大さじ{tbsp} = {tbsp*15}ml = 小さじ{tbsp*3}\")\n# 粉類は体積と重さが違う\nprint(\"小麦粉大さじ1≒9g、砂糖大さじ1≒12g、塩小さじ1≒6g（目安）\")"
   },
   {
    "name": "温度換算と逆算（摂氏・華氏・ケルビン）",
    "code": "def show(c):\n    print(f\"{c:6.1f}℃ = {c*9/5+32:6.1f}°F = {c+273.15:6.2f}K\")\nfor c in [-40,0,20,36.5,100]: show(c)\nf=72\nprint(f\"{f}°F を摂氏に逆算: ({f}-32)×5/9 = {(f-32)*5/9:.1f}℃\")\nprint(\"-40では摂氏と華氏が一致するのが面白い点\")\nprint(\"温度差は換算が違う: 10℃差 = 18°F差（+32はしない）\")\nshow(37.0)\nprint(\"絶対零度 -273.15℃ = 0K。これより低い温度はない\")"
   },
   {
    "name": "インチ・フィート・ポンド換算と分数表示",
    "code": "from fractions import Fraction\ninch=5.5\nprint(f\"{inch}インチ = {inch*2.54:.2f}cm\")\ncm=30\nprint(f\"{cm}cm = {cm/2.54:.3f}インチ ≒ {Fraction(cm/2.54).limit_denominator(16)} インチ\")\nprint(f\"6フィート = {6*30.48:.1f}cm、1マイル={1609.344/1000:.3f}km\")\nprint(f\"150ポンド = {150*0.453592:.1f}kg、1オンス={28.3495:.1f}g\")\nfor i in [1,2,3,4]:\n    print(f\"{i}/4インチ = {i/4*25.4:.2f}mm\")"
   },
   {
    "name": "固定レート明記の通貨風換算と手数料",
    "code": "# レートは説明用の固定値。実際の為替相場ではない\nrates={\"USD\":155.0,\"EUR\":168.0,\"GBP\":197.0}  # 1単位あたり円（仮定）\nyen=50000; fee=0.015\nfor cur,rate in rates.items():\n    gross=yen/rate; net=gross*(1-fee)\n    print(f\"{yen:,}円 → {cur} {gross:.2f}（手数料{fee*100:.1f}%差引後 {net:.2f}）\")\nprint(\"逆算: 100USD × 155円 =\",100*155,\"円（手数料前）\")\nprint(\"両替は往復で手数料が2回かかる点に注意\")"
   },
   {
    "name": "混合比・希釈・濃度の計算",
    "code": "# 濃度30%の液を水で薄めて10%を600ml作る\ntarget_vol,target_conc,stock_conc=600,0.10,0.30\nstock=target_vol*target_conc/stock_conc\nprint(f\"原液 {stock:.0f}ml + 水 {target_vol-stock:.0f}ml で10%が600ml\")\n# 2液混合で中間の濃度を作る\nfor a_vol in [100,200,300]:\n    conc=(a_vol*0.30+(600-a_vol)*0.05)/600\n    print(f\"30%液{a_vol}ml+5%液{600-a_vol}ml → {conc*100:.1f}%\")\nprint(\"比 3:2 で500g作るなら\",500*3/5,\"g と\",500*2/5,\"g\")"
   },
   {
    "name": "往復平均速度は調和平均になる",
    "code": "dist=60; go,back=60,30  # km/h\ntime=dist/go+dist/back\navg=2*dist/time\nprint(f\"行き{go}km/h・帰り{back}km/h、片道{dist}km\")\nprint(f\"所要 {time:.1f}時間、平均速度 {avg:.1f}km/h\")\nprint(f\"単純平均 {(go+back)/2:.0f}km/h にはならない（遅い区間の時間が長い）\")\nharmonic=2/(1/go+1/back)\nprint(\"調和平均 2/(1/60+1/30) =\",harmonic)\nfor v in [20,40,120]:\n    print(f\"帰り{v}km/hなら平均 {2/(1/60+1/v):.1f}km/h\")"
   },
   {
    "name": "人数×日数の作業量（人日）計算",
    "code": "work=6*10  # 6人で10日 = 60人日\nprint(\"総作業量:\",work,\"人日\")\nfor people in [3,4,5,6,8,12]:\n    print(f\"{people}人なら {work/people:.1f}日\")\n# 途中から増員する計画\ndone=4*5; rest=work-done\nprint(f\"4人で5日進めると残り{rest}人日、8人に増やすとあと{rest/8:.1f}日\")\nprint(\"ただし連携コストで人数ほど速くならないのが現実\")"
   },
   {
    "name": "デシベル計算（音圧と電力の違い）",
    "code": "import math\nfor ratio in [2,10,100,1000]:\n    print(f\"電力比{ratio}倍 = {10*math.log10(ratio):.1f}dB / 音圧比なら {20*math.log10(ratio):.1f}dB\")\nprint(\"+3dBで電力2倍、+10dBで電力10倍、音圧では+6dBで2倍\")\nbase=60\nfor add_db in [3,10,20]:\n    print(f\"{base}dBに+{add_db}dB → 電力{10**(add_db/10):.1f}倍\")\nprint(\"同じ音源2台を重ねると約+3dB（単純に2倍のdBにはならない）\")"
   },
   {
    "name": "度分秒と小数度・ラジアンの相互変換",
    "code": "import math\ndeg,minute,sec=35,41,22.4\ndecimal=deg+minute/60+sec/3600\nprint(f\"{deg}°{minute}'{sec}\\\" = {decimal:.6f}° = {math.radians(decimal):.6f} rad\")\nx=139.767125\nd=int(x); m=int((x-d)*60); s=((x-d)*60-m)*60\nprint(f\"{x}° = {d}°{m}'{s:.1f}\\\"\")\nfor r in [math.pi/6,math.pi/4,math.pi/2,math.pi]:\n    print(f\"{r:.4f} rad = {math.degrees(r):.0f}°\")"
   },
   {
    "name": "極座標と直交座標・方位角の変換",
    "code": "import math\nx,y=3,4\nr=math.hypot(x,y); theta=math.degrees(math.atan2(y,x))\nprint(f\"点({x},{y}) → 距離{r}、角度{theta:.1f}°\")\nr2,th2=10,30\nprint(f\"距離{r2}・角度{th2}° → ({r2*math.cos(math.radians(th2)):.2f}, {r2*math.sin(math.radians(th2)):.2f})\")\n# 北を0度・時計回りの方位角に直す\nbearing=(90-theta)%360\nprint(f\"数学の角度{theta:.1f}°は方位角では{bearing:.1f}°\")\nfor name,b in [(\"北\",0),(\"東\",90),(\"南\",180),(\"西\",270)]:\n    print(name,b,\"°\")"
   }
  ]
 },
 "py30": {
  "label": "実用計算：幾何・面積・体積・測量",
  "items": [
   {
    "name": "部屋の面積・畳・坪換算と壁紙量",
    "code": "w,d,h=3.6,4.5,2.4\nfloor=w*d\nprint(f\"床 {w}×{d}m = {floor:.1f}㎡ = {floor/1.62:.1f}畳 = {floor/3.3058:.1f}坪\")\nwall=2*(w+d)*h\nprint(f\"壁面積（開口部除く前）{wall:.1f}㎡\")\nroll=10  # 1ロールで貼れる面積の仮定\nimport math\nprint(f\"1ロール{roll}㎡仮定・ロス10%込みで {math.ceil(wall*1.1/roll)} ロール\")\nprint(\"1坪=3.3058㎡、1畳は地域で違う（江戸間1.55㎡前後）\")"
   },
   {
    "name": "座標から土地面積（靴ひも公式）と坪",
    "code": "pts=[(0,0),(12,0),(14,8),(6,11),(0,7)]\narea2=0\nfor i in range(len(pts)):\n    x1,y1=pts[i]; x2,y2=pts[(i+1)%len(pts)]\n    area2+=x1*y2-x2*y1\n    print(f\"辺{i}: {x1}×{y2} - {x2}×{y1} = {x1*y2-x2*y1}\")\narea=abs(area2)/2\nprint(f\"面積 {area:.1f}㎡ = {area/3.3058:.1f}坪\")\nper=sum(((pts[(i+1)%len(pts)][0]-x)**2+(pts[(i+1)%len(pts)][1]-y)**2)**.5 for i,(x,y) in enumerate(pts))\nprint(f\"周囲長 約{per:.1f}m（フェンス長さの目安）\")"
   },
   {
    "name": "ピザ・円形商品の面積あたり価格比較",
    "code": "import math\nitems=[(\"M 25cm\",25,1200),(\"L 30cm\",30,1600),(\"XL 35cm\",35,2100)]\nfor name,d,price in items:\n    area=math.pi*(d/2)**2\n    print(f\"{name}: 面積{area:.0f}cm² {price}円 → 100cm²あたり{price/area*100:.0f}円\")\nprint(\"直径1.2倍で面積は1.44倍。直径の比で比べると損得を誤る\")\nprint(f\"30cmは25cmの面積比 {(30/25)**2:.2f}倍\")\nprint(f\"25cmを2枚買う面積 {2*3.14159*12.5**2:.0f}cm² は35cm1枚より小さい\")"
   },
   {
    "name": "円柱タンクの容量と水位からの残量",
    "code": "import math\nr,h=0.5,1.2  # m\nvol=math.pi*r*r*h\nprint(f\"半径{r}m・高さ{h}m → {vol:.3f}m³ = {vol*1000:.0f}L\")\nfor level in [0.3,0.6,0.9,1.2]:\n    print(f\"水位{level}m → {math.pi*r*r*level*1000:.0f}L\")\ntarget=500  # L\nprint(f\"{target}L入れる水位は {target/1000/(math.pi*r*r):.2f}m\")\nprint(\"横置き円柱は水位と量が比例しない点が別問題になる\")"
   },
   {
    "name": "直方体水槽の水位と給水時間",
    "code": "w,d,h=60,30,36  # cm\nfull=w*d*h/1000\nprint(f\"満水 {full:.1f}L\")\nfor level in [10,20,30]:\n    print(f\"水深{level}cm → {w*d*level/1000:.1f}L\")\nflow=8  # L/分\nprint(f\"流量{flow}L/分なら満水まで {full/flow:.1f}分\")\nprint(f\"水を5cm下げる排水量は {w*d*5/1000:.1f}L\")"
   },
   {
    "name": "三角形の土地をヘロンの公式で測る",
    "code": "import math\na,b,c=13,14,15\ns=(a+b+c)/2\narea=math.sqrt(s*(s-a)*(s-b)*(s-c))\nprint(f\"3辺{a},{b},{c} 半周長s={s}\")\nprint(f\"面積 √({s}×{s-a}×{s-b}×{s-c}) = {area:.1f}㎡ = {area/3.3058:.1f}坪\")\nprint(f\"辺{c}を底辺とした高さ {2*area/c:.2f}m\")\n# 三角形が作れるかの判定\nfor tri in [(3,4,5),(2,3,9)]:\n    x,y,z=sorted(tri); print(tri,\"作れる\" if x+y>z else \"作れない（2辺の和が最長辺以下）\")"
   },
   {
    "name": "勾配率・角度・斜面長さの換算",
    "code": "import math\nrise,run=1.5,10\ngrade=rise/run*100; angle=math.degrees(math.atan(rise/run))\nslope=math.hypot(rise,run)\nprint(f\"水平{run}mで高さ{rise}m → 勾配{grade:.0f}%、角度{angle:.1f}°、斜面{slope:.2f}m\")\nfor g in [5,10,20,50,100]:\n    print(f\"勾配{g}% = {math.degrees(math.atan(g/100)):.1f}°\")\nprint(\"100%勾配は45°。%と度は比例しない\")\nprint(f\"車椅子スロープ1/12勾配は {100/12:.1f}%・{math.degrees(math.atan(1/12)):.1f}°\")"
   },
   {
    "name": "階段の段数・蹴上・踏面の設計計算",
    "code": "import math\nfloor_h=280  # cm\nfor target in [16,17,18,19,20]:\n    steps=math.ceil(floor_h/target); riser=floor_h/steps\n    tread=63-2*riser  # 2×蹴上+踏面≒63cmの目安式\n    print(f\"蹴上目安{target}cm → {steps}段、実蹴上{riser:.1f}cm、踏面目安{tread:.1f}cm\")\nsteps=17; riser=floor_h/steps; tread=63-2*riser\nprint(f\"採用例: {steps}段、水平距離 {(steps-1)*tread:.0f}cm\")\nprint(\"段数は切り上げ、実蹴上は均等割り直すのが要点\")"
   },
   {
    "name": "影の長さから建物の高さを測る",
    "code": "import math\nstick_h,stick_shadow=1.0,0.8\nbuilding_shadow=18.4\nh=building_shadow*stick_h/stick_shadow\nprint(f\"棒{stick_h}mの影{stick_shadow}m → 比 {stick_h/stick_shadow:.2f}\")\nprint(f\"建物の影{building_shadow}m → 高さ約{h:.1f}m\")\nangle=math.degrees(math.atan(stick_h/stick_shadow))\nprint(f\"太陽高度は約{angle:.1f}°\")\nprint(\"同じ時刻に測ること、地面が水平なことが前提\")"
   },
   {
    "name": "地図縮尺から実距離と実面積",
    "code": "scale=25000\nmap_cm=7.2\nreal_m=map_cm*scale/100\nprint(f\"1/{scale}地図で{map_cm}cm → 実距離 {real_m:.0f}m\")\nmap_area=12  # cm²\nreal_area=map_area*(scale/100)**2\nprint(f\"地図上{map_area}cm² → 実面積 {real_area:,.0f}㎡ = {real_area/10000:.2f}ha\")\nprint(\"長さは縮尺倍、面積は縮尺の2乗倍になる\")\nfor s in [1000,10000,50000]:\n    print(f\"1/{s}では地図1cm={s/100:.0f}m、1cm²={(s/100)**2:,.0f}㎡\")"
   },
   {
    "name": "緯度経度から距離と方位（ハバーサイン）",
    "code": "import math\ndef dist_bearing(lat1,lon1,lat2,lon2):\n    R=6371; p1,p2=math.radians(lat1),math.radians(lat2)\n    dp=math.radians(lat2-lat1); dl=math.radians(lon2-lon1)\n    a=math.sin(dp/2)**2+math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2\n    d=2*R*math.asin(math.sqrt(a))\n    y=math.sin(dl)*math.cos(p2); x=math.cos(p1)*math.sin(p2)-math.sin(p1)*math.cos(p2)*math.cos(dl)\n    return d,(math.degrees(math.atan2(y,x))+360)%360\n# 東京駅付近と新宿駅付近の概略座標\nd,b=dist_bearing(35.681,139.767,35.690,139.700)\nprint(f\"直線距離 約{d:.1f}km、方位 約{b:.0f}°（西寄り）\")\nd2,b2=dist_bearing(35.681,139.767,34.702,135.496)\nprint(f\"東京→大阪付近 約{d2:.0f}km、方位 約{b2:.0f}°\")"
   },
   {
    "name": "ベクトルの内積・なす角・仕事量",
    "code": "import math\na=(3,4); b=(5,-2)\ndot=a[0]*b[0]+a[1]*b[1]\nna=math.hypot(*a); nb=math.hypot(*b)\nangle=math.degrees(math.acos(dot/(na*nb)))\nprint(f\"a={a} b={b} 内積={dot} |a|={na:.2f} |b|={nb:.2f}\")\nprint(f\"なす角 {angle:.1f}°（内積が負なら90°より大きい）\")\nprint(f\"a方向へのbの射影 {dot/na:.2f}\")\nforce,move,deg=50,10,30\nprint(f\"力{force}N・移動{move}m・角度{deg}°の仕事 {force*move*math.cos(math.radians(deg)):.0f}J\")"
   },
   {
    "name": "2直線の交点・平行・垂直判定",
    "code": "# 直線を ax+by=c の形で扱う\ndef intersect(l1,l2):\n    a1,b1,c1=l1; a2,b2,c2=l2\n    det=a1*b2-a2*b1\n    if abs(det)<1e-9: return None\n    return ((c1*b2-c2*b1)/det,(a1*c2-a2*c1)/det)\nprint(\"2x+y=7 と x-y=2 の交点:\",intersect((2,1,7),(1,-1,2)))\nprint(\"平行な組:\",intersect((1,1,3),(2,2,8)))\n# 傾きの積が-1なら垂直\nfor m1,m2 in [(2,-0.5),(3,3),(1,2)]:\n    rel=\"垂直\" if abs(m1*m2+1)<1e-9 else \"平行\" if m1==m2 else \"どちらでもない\"\n    print(f\"傾き{m1}と{m2}: {rel}\")"
   },
   {
    "name": "円の弦の長さと接線の長さ",
    "code": "import math\nr=10; dist_center=6  # 中心から弦までの距離\nchord=2*math.sqrt(r*r-dist_center**2)\nprint(f\"半径{r}、中心から{dist_center}の弦の長さ {chord:.1f}\")\noutside=26  # 中心から外部の点まで\ntangent=math.sqrt(outside**2-r*r)\nprint(f\"中心から{outside}の点からの接線長 {tangent:.1f}\")\nprint(f\"接点までの角度 {math.degrees(math.acos(r/outside)):.1f}°\")\nprint(\"半径と接線は接点で直角になるのが計算の鍵\")"
   },
   {
    "name": "正多角形の内角・面積・外接円逆算",
    "code": "import math\nfor n in [3,4,5,6,8,12]:\n    inner=(n-2)*180/n\n    side=10\n    area=n*side*side/(4*math.tan(math.pi/n))\n    R=side/(2*math.sin(math.pi/n))\n    print(f\"正{n}角形 内角{inner:.0f}° 一辺{side}で面積{area:.1f} 外接円半径{R:.2f}\")\n# 面積から一辺を逆算（正六角形）\narea=200; n=6\nside=math.sqrt(4*area*math.tan(math.pi/n)/n)\nprint(f\"面積{area}の正六角形の一辺は約{side:.2f}\")"
   },
   {
    "name": "扇形の弧長・面積と中心角の逆算",
    "code": "import math\nr,deg=12,75\narc=2*math.pi*r*deg/360; area=math.pi*r*r*deg/360\nprint(f\"半径{r}・中心角{deg}° → 弧長{arc:.2f}、面積{area:.1f}\")\nprint(f\"弧長{arc:.2f}から中心角を逆算: {arc/r*180/math.pi:.0f}°\")\nprint(f\"面積{area:.1f}から半径を逆算: {math.sqrt(area*360/(math.pi*deg)):.1f}\")\nprint(\"弧長=半径×ラジアン、という関係が逆算の土台\")\nprint(f\"中心角180°なら半円: 弧長{3.14159*r:.1f}、面積{3.14159*r*r/2:.1f}\")"
   },
   {
    "name": "楕円の面積と周長（ラマヌジャン近似）",
    "code": "import math\na,b=5,3\narea=math.pi*a*b\nh=((a-b)/(a+b))**2\nper=math.pi*(a+b)*(1+3*h/(10+math.sqrt(4-3*h)))\nprint(f\"長半径{a}・短半径{b} → 面積{area:.2f}\")\nprint(f\"周長（ラマヌジャン近似）約{per:.2f}\")\nprint(\"楕円の周長には初等的な正確な公式がないため近似を使う\")\nprint(f\"同じ面積の円の半径は {math.sqrt(a*b):.2f}、周長{2*math.pi*math.sqrt(a*b):.2f}\")"
   },
   {
    "name": "円錐台バケツの容量計算",
    "code": "import math\nR,r,h=15,10,28  # 上半径・下半径・高さ cm\nvol=math.pi*h/3*(R*R+R*r+r*r)/1000\nprint(f\"上半径{R}・下半径{r}・高さ{h}cm → {vol:.2f}L\")\n# 円柱として概算するとどれだけずれるか\ncyl=math.pi*R*R*h/1000\nprint(f\"上半径の円柱で概算すると{cyl:.2f}L（{cyl-vol:.2f}L多く見積もる）\")\nfor level in [7,14,21,28]:\n    rl=r+(R-r)*level/h\n    v=math.pi*level/3*(rl*rl+rl*r+r*r)/1000\n    print(f\"深さ{level}cmまで {v:.2f}L\")"
   },
   {
    "name": "塗料の必要量と缶数の切り上げ",
    "code": "import math\narea=42; coats=2; coverage=8  # ㎡/L の仮定\nneed=area*coats/coverage\nprint(f\"{area}㎡×{coats}回塗り ÷ {coverage}㎡/L = {need:.2f}L\")\nfor can in [0.7,1.6,4,14]:\n    print(f\"{can}L缶なら {math.ceil(need/can)} 缶（合計{math.ceil(need/can)*can:.1f}L）\")\nprint(f\"下地の吸い込みで2割増しなら {need*1.2:.2f}L\")\nprint(\"缶数は割り算の切り捨てではなく切り上げが実務\")"
   },
   {
    "name": "タイル敷き詰めの枚数と切りしろ",
    "code": "import math\nroom_w,room_d=270,180  # cm\ntile=30; gap=0.3\ncols=math.ceil((room_w+gap)/(tile+gap)); rows=math.ceil((room_d+gap)/(tile+gap))\nprint(f\"{room_w}×{room_d}cmに{tile}cmタイル（目地{gap}cm）\")\nprint(f\"横{cols}枚×縦{rows}枚 = {cols*rows}枚\")\nprint(f\"予備5%込み {math.ceil(cols*rows*1.05)}枚\")\ncut_w=room_w-(cols-1)*(tile+gap)\nprint(f\"端のタイルは幅約{cut_w:.1f}cmに切ることになる\")"
   },
   {
    "name": "箱の容積・表面積・対角線で入るか判定",
    "code": "import math\nw,d,h=40,30,25\nprint(f\"容積 {w*d*h/1000:.1f}L、表面積 {2*(w*d+d*h+h*w)}cm²\")\ndiag=math.sqrt(w*w+d*d+h*h)\nprint(f\"空間対角線 {diag:.1f}cm\")\nfor length in [45,55,60]:\n    print(f\"長さ{length}cmの棒: {'入る' if length<=diag else '入らない'}\")\nprint(f\"底面対角線は{math.sqrt(w*w+d*d):.1f}cm。斜め置きで得をする\")"
   },
   {
    "name": "パイプ断面積と流量の計算",
    "code": "import math\nfor d_mm in [13,20,25,50]:\n    area=math.pi*(d_mm/2000)**2  # m²\n    v=1.0  # 流速 m/s\n    flow=area*v*1000  # L/s\n    print(f\"内径{d_mm}mm 断面積{area*1e4:.1f}cm² 流速{v}m/sで {flow:.2f}L/s = {flow*60:.0f}L/分\")\nprint(\"内径2倍で断面積は4倍、流量も4倍になる\")\ntarget=20/60  # 20L/分をL/sに\narea_needed=target/1000/1.0\nprint(f\"20L/分に必要な内径は約{2*math.sqrt(area_needed/math.pi)*1000:.0f}mm（流速1m/s仮定）\")"
   },
   {
    "name": "カメラ画角と焦点距離・センサーサイズ",
    "code": "import math\ndef fov(sensor_mm,focal):\n    return 2*math.degrees(math.atan(sensor_mm/2/focal))\nfor focal in [16,24,35,50,85,135]:\n    print(f\"焦点距離{focal}mm: 水平画角{fov(36,focal):.1f}° 垂直{fov(24,focal):.1f}°\")\nprint(f\"APS-C(23.5mm幅)で24mmレンズは水平{fov(23.5,24):.1f}°\")\ndist=5; width=2*dist*math.tan(math.radians(fov(36,35)/2))\nprint(f\"35mmレンズで{dist}m先に写る幅は約{width:.1f}m\")"
   },
   {
    "name": "画面インチから幅・高さ・ppi計算",
    "code": "import math\nfor inch,w_px,h_px in [(6.1,1179,2556),(15.6,1920,1080),(27,2560,1440)]:\n    ratio=math.hypot(w_px,h_px)\n    w_in=inch*w_px/ratio; h_in=inch*h_px/ratio\n    ppi=ratio/inch\n    print(f\"{inch}型 {w_px}×{h_px}: 約{w_in*2.54:.1f}×{h_in*2.54:.1f}cm、{ppi:.0f}ppi\")\nprint(\"対角線インチだけでは幅は決まらず、縦横比が必要\")\nprint(\"同じ27型でも4K(3840×2160)なら約163ppiで文字が細かく表示できる\")"
   },
   {
    "name": "A判用紙サイズと拡大縮小率",
    "code": "import math\nw,h=841,1189  # A0 mm\nfor n in range(7):\n    print(f\"A{n}: {w}×{h}mm 面積{w*h/1e6:.3f}㎡\")\n    w,h=h//2,w\nprint(\"A4→A3は面積2倍、辺は√2倍≒141%拡大\")\nprint(f\"A4→B4の目安拡大率 約{257/210*100:.0f}%（短辺比）\")\nprint(f\"√2={math.sqrt(2):.4f} がA判の縦横比の正体\")"
   }
  ]
 },
 "py31": {
  "label": "実用計算：統計・確率・お金の計算",
  "items": [
   {
    "name": "データ要約レポート（平均・中央値・散らばり）",
    "code": "import statistics as st\ndata=[62,71,58,90,77,71,84,66,71,95,53,88]\nprint(\"データ:\",sorted(data))\nprint(f\"件数{len(data)} 合計{sum(data)} 平均{st.mean(data):.1f} 中央値{st.median(data)} 最頻値{st.mode(data)}\")\nprint(f\"範囲{min(data)}〜{max(data)} 標準偏差{st.pstdev(data):.1f} 分散{st.pvariance(data):.1f}\")\nq=st.quantiles(data,n=4)\nprint(f\"四分位数 Q1={q[0]} 中央={q[1]} Q3={q[2]}\")\nprint(\"平均と中央値の差が大きいと、外れ値や偏りのサイン\")"
   },
   {
    "name": "偏差値とzスコアの計算",
    "code": "scores=[52,64,71,78,85,92]\nmean=sum(scores)/len(scores)\nvar=sum((x-mean)**2 for x in scores)/len(scores); sd=var**.5\nprint(f\"平均{mean:.1f} 標準偏差{sd:.1f}\")\nfor x in scores:\n    z=(x-mean)/sd\n    print(f\"{x}点: z={z:+.2f} 偏差値{50+10*z:.1f}\")\nprint(\"偏差値は平均50・標準偏差10に直しただけの物差し\")"
   },
   {
    "name": "移動平均と指数平滑で傾向を読む",
    "code": "sales=[102,98,110,121,115,130,128,142,138,150]\nprint(\"月  売上  3か月移動平均\")\nfor i,v in enumerate(sales):\n    ma=sum(sales[i-2:i+1])/3 if i>=2 else None\n    print(f\"{i+1:2}  {v:4}  {ma:.1f}\" if ma else f\"{i+1:2}  {v:4}  -\")\nalpha=0.4; s=sales[0]\nfor v in sales[1:]: s=alpha*v+(1-alpha)*s\nprint(f\"指数平滑(α={alpha})の最終値 {s:.1f}（直近を重く見る）\")"
   },
   {
    "name": "線形回帰で予測し残差を確認",
    "code": "x=[1,2,3,4,5,6,7,8]; y=[3.1,4.9,7.2,8.8,11.1,12.9,15.2,16.8]\nmx=sum(x)/len(x); my=sum(y)/len(y)\nslope=sum((a-mx)*(b-my) for a,b in zip(x,y))/sum((a-mx)**2 for a in x)\nintercept=my-slope*mx\nprint(f\"回帰直線 y = {slope:.3f}x + {intercept:.3f}\")\nfor a,b in zip(x,y):\n    pred=slope*a+intercept\n    print(f\"x={a} 実測{b} 予測{pred:.2f} 残差{b-pred:+.2f}\")\nprint(f\"x=10の予測 {slope*10+intercept:.1f}（範囲外の外挿は要注意）\")"
   },
   {
    "name": "相関係数と散布図のASCII表示",
    "code": "x=[10,15,20,25,30,35,40]; y=[22,28,31,39,42,51,55]\nmx=sum(x)/len(x); my=sum(y)/len(y)\ncov=sum((a-mx)*(b-my) for a,b in zip(x,y))\nr=cov/(sum((a-mx)**2 for a in x)*sum((b-my)**2 for b in y))**.5\nprint(f\"相関係数 r={r:.3f}（1に近いほど直線関係が強い）\")\ngrid=[[\" \"]*36 for _ in range(10)]\nfor a,b in zip(x,y):\n    col=int((a-10)/30*35); row=9-int((b-20)/40*9)\n    grid[row][col]=\"*\"\nfor row in grid: print(\"\".join(row))\nprint(\"相関があっても因果とは限らない点に注意\")"
   },
   {
    "name": "度数分布表とヒストグラム（スタージェスの公式）",
    "code": "import math\ndata=[12,15,18,21,22,24,25,27,29,31,33,35,36,38,41,44,47,52,58,63]\nk=math.ceil(1+math.log2(len(data)))\nwidth=math.ceil((max(data)-min(data))/k)\nprint(f\"件数{len(data)} → 階級数{k}、階級幅{width}\")\nlo=min(data)\nfor i in range(k):\n    hi=lo+width\n    cnt=sum(1 for v in data if lo<=v<hi or (i==k-1 and v==hi))\n    print(f\"{lo:3}〜{hi:3}: {'#'*cnt} {cnt}\")\n    lo=hi"
   },
   {
    "name": "平均の標準誤差と信頼区間",
    "code": "import statistics as st, math\nsample=[24.1,25.3,23.8,26.0,24.7,25.1,23.9,24.4,25.6,24.9]\nmean=st.mean(sample); sd=st.stdev(sample); n=len(sample)\nse=sd/math.sqrt(n)\nprint(f\"標本平均{mean:.2f} 標本標準偏差{sd:.2f} n={n}\")\nprint(f\"標準誤差 {se:.3f}\")\nprint(f\"95%信頼区間（正規近似） {mean-1.96*se:.2f} 〜 {mean+1.96*se:.2f}\")\nprint(f\"nを4倍にすると標準誤差は半分: {sd/math.sqrt(n*4):.3f}\")"
   },
   {
    "name": "割合の信頼区間（ウィルソン区間）",
    "code": "import math\ndef wilson(success,n,z=1.96):\n    p=success/n; den=1+z*z/n\n    center=(p+z*z/(2*n))/den\n    half=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den\n    return center-half,center+half\nfor s,n in [(40,100),(400,1000),(4,10)]:\n    lo,hi=wilson(s,n)\n    print(f\"{s}/{n}={s/n:.0%} の95%区間 {lo:.1%}〜{hi:.1%}\")\nprint(\"同じ40%でも n が小さいほど区間は広い\")"
   },
   {
    "name": "調査に必要なサンプルサイズの計算",
    "code": "import math\n# 割合調査: 必要数 = z^2 * p(1-p) / 誤差^2\nfor margin in [0.10,0.05,0.03,0.01]:\n    n=math.ceil(1.96**2*0.25/margin**2)\n    print(f\"許容誤差±{margin*100:.0f}% → 約{n:,}人\")\nprint(\"誤差を半分にするには人数が4倍必要\")\nprint(\"母集団が巨大でも必要数はほぼ変わらないのが直感に反する点\")\nprint(f\"母集団1万人でも有限母集団補正後は約{round(1067/(1+1066/10000))}人で足りる場合がある\")"
   },
   {
    "name": "二項検定でコインの偏りを判定",
    "code": "from math import comb\nn,k=20,15  # 20回中15回表\np=sum(comb(n,i) for i in range(k,n+1))/2**n\nprint(f\"公平なコインで{n}回中{k}回以上表の確率 {p:.4f}\")\nfor k in [12,14,15,16,18]:\n    p=sum(comb(n,i) for i in range(k,n+1))/2**n\n    print(f\"  {k}回以上: {p:.4f} {'有意水準5%で偏り疑い' if p<0.05 else ''}\")\nprint(\"p値は『公平でもこれくらい起きる確率』であって偏りの確率ではない\")"
   },
   {
    "name": "カイ二乗検定でサイコロの公平さを見る",
    "code": "observed=[18,22,15,25,20,20]\nn=sum(observed); expected=n/6\nchi2=sum((o-expected)**2/expected for o in observed)\nprint(\"観測:\",observed,\"期待:\",expected)\nfor i,o in enumerate(observed,1):\n    print(f\"目{i}: 観測{o} 寄与{(o-expected)**2/expected:.2f}\")\nprint(f\"カイ二乗値 {chi2:.2f}（自由度5、5%点は11.07）\")\nprint(\"11.07未満なら『偏りとは言えない』判定になる\")"
   },
   {
    "name": "IQR法による外れ値検出",
    "code": "data=sorted([48,52,55,57,59,60,62,64,66,68,70,72,145])\ndef quantile(sorted_data,q):\n    pos=(len(sorted_data)-1)*q; lo=int(pos); frac=pos-lo\n    if lo+1<len(sorted_data): return sorted_data[lo]*(1-frac)+sorted_data[lo+1]*frac\n    return sorted_data[lo]\nq1,q3=quantile(data,0.25),quantile(data,0.75); iqr=q3-q1\nlo,hi=q1-1.5*iqr,q3+1.5*iqr\nprint(f\"Q1={q1} Q3={q3} IQR={iqr}\")\nprint(f\"正常範囲の目安 {lo:.1f}〜{hi:.1f}\")\nprint(\"外れ値:\",[v for v in data if v<lo or v>hi])\nprint(\"外れ値は即削除せず、入力ミスか本物かを確認する\")"
   },
   {
    "name": "年平均成長率CAGRの計算",
    "code": "start,end,years=100,161,5\ncagr=(end/start)**(1/years)-1\nprint(f\"{years}年で{start}→{end}: CAGR {cagr:.2%}\")\nv=start\nfor y in range(1,years+1):\n    v*=1+cagr; print(f\"{y}年目 {v:.1f}\")\nprint(f\"単純平均 {(end/start-1)/years:.1%} とは違う（複利で均す）\")\nprint(f\"2倍になる年数の目安 72÷{cagr*100:.1f} ≒ {72/(cagr*100):.1f}年（72の法則）\")"
   },
   {
    "name": "単利と複利の増え方の比較表",
    "code": "principal=1000000; rate=0.03\nprint(\"年  単利        複利\")\nfor year in range(0,21,5):\n    simple=principal*(1+rate*year)\n    compound=principal*(1+rate)**year\n    print(f\"{year:2}  {simple:10,.0f}  {compound:10,.0f}\")\nprint(\"差は年数とともに開く。複利は『利息にも利息』が付く\")\nprint(f\"年利3%で2倍になるのは複利で約{72/3:.0f}年（72の法則）\")"
   },
   {
    "name": "ローン風の月返済額と償還表（計算例）",
    "code": "# 条件を置いた計算例であり、借入の助言ではない\nprincipal=30000000; annual=0.015; years=35\nr=annual/12; n=years*12\npay=principal*r/(1-(1+r)**-n)\nprint(f\"借入{principal:,}円 年利{annual*100}% {years}年 → 月々約{pay:,.0f}円\")\nbalance=principal; total_interest=0\nfor year in range(1,years+1):\n    for _ in range(12):\n        interest=balance*r; total_interest+=interest\n        balance-=pay-interest\n    if year in (1,5,10,20,35):\n        print(f\"{year}年後 残高約{max(balance,0):,.0f}円\")\nprint(f\"利息総額 約{total_interest:,.0f}円\")"
   },
   {
    "name": "積立の将来額と必要月額の逆算（仮定明記）",
    "code": "# 利回りは仮定であり、将来の成果を保証するものではない\nmonthly=30000; annual=0.04; years=20\nr=annual/12; n=years*12\nfuture=monthly*((1+r)**n-1)/r\nprint(f\"月{monthly:,}円×{years}年、年利{annual*100:.0f}%仮定 → 約{future:,.0f}円\")\nprint(f\"元本 {monthly*n:,}円、運用益部分 約{future-monthly*n:,.0f}円\")\ntarget=10000000\nneed=target*r/((1+r)**n-1)\nprint(f\"目標{target:,}円に必要な月額 約{need:,.0f}円（同じ仮定）\")"
   },
   {
    "name": "割引現在価値NPVの計算例",
    "code": "rate=0.05\ncashflows=[-1000,300,350,400,450]  # 万円、0年目が初期投資\nnpv=0\nfor t,cf in enumerate(cashflows):\n    pv=cf/(1+rate)**t; npv+=pv\n    print(f\"{t}年目 {cf}万円 → 現在価値 {pv:.1f}万円\")\nprint(f\"NPV {npv:.1f}万円（割引率{rate*100:.0f}%仮定）\")\nprint(\"将来のお金は割引率の分だけ現在価値が下がる、という考え方\")"
   },
   {
    "name": "損益分岐点の計算",
    "code": "fixed=1200000; price=2500; variable=1500\nmargin=price-variable\nbep=fixed/margin\nprint(f\"固定費{fixed:,}円、単価{price}円、変動費{variable}円\")\nprint(f\"1個あたり限界利益 {margin}円 → 分岐点 {bep:.0f}個、売上{bep*price:,.0f}円\")\nfor units in [800,1200,1600,2000]:\n    print(f\"{units}個販売 → 利益{units*margin-fixed:,}円\")\nprint(f\"安全余裕率: 1600個販売時は {(1600-bep)/1600*100:.0f}% の余裕\")"
   },
   {
    "name": "発注点と安全在庫の目安計算",
    "code": "import math\ndaily_mean,daily_sd,lead_days=20,6,5\ndemand_lead=daily_mean*lead_days\nsafety=1.65*daily_sd*math.sqrt(lead_days)  # 95%水準の係数\nprint(f\"リードタイム{lead_days}日の平均需要 {demand_lead}個\")\nprint(f\"安全在庫（95%水準の目安）約{safety:.0f}個\")\nprint(f\"発注点 = {demand_lead}+{safety:.0f} = {demand_lead+safety:.0f}個を切ったら発注\")\nprint(\"ばらつきが大きいほど、またリードタイムが長いほど安全在庫は増える\")"
   },
   {
    "name": "待ち行列M/M/1の待ち時間公式",
    "code": "arrival=8; service=10  # 人/時\nrho=arrival/service\nwait_q=rho/(service-arrival)  # 時間\nprint(f\"到着{arrival}人/時、処理{service}人/時、利用率{rho:.0%}\")\nprint(f\"平均待ち時間（列）約{wait_q*60:.0f}分、滞在 約{(wait_q+1/service)*60:.0f}分\")\nfor a in [5,8,9,9.5]:\n    rho=a/service; w=rho/(service-a)*60\n    print(f\"到着{a}人/時（利用率{rho:.0%}）→ 待ち約{w:.0f}分\")\nprint(\"利用率が100%に近づくと待ち時間は急激に伸びる\")"
   },
   {
    "name": "ガチャ確率：n回で少なくとも1回当たる",
    "code": "p=0.03\nfor n in [10,30,50,100,200]:\n    print(f\"{n}回引いて1回以上当たる確率 {(1-(1-p)**n)*100:.1f}%\")\nprint(f\"当たるまでの期待回数 {1/p:.1f}回\")\nprint(f\"中央値（半分の人が当たる回数）約{__import__('math').log(0.5)/__import__('math').log(1-p):.0f}回\")\nprint(\"期待回数引いても当たらない人が約37%残る\")\nprint(f\"90%の確率で当てるには約{__import__('math').ceil(__import__('math').log(0.1)/__import__('math').log(1-p))}回必要\")\nprint(\"天井（確定枠）があるかどうかで必要回数の上限が変わる\")"
   },
   {
    "name": "組合せ抽選の確率（超幾何分布）",
    "code": "from math import comb\n# 43個から6個選ぶ形式で、当たり6個中k個一致する確率\ntotal=comb(43,6)\nfor k in range(7):\n    ways=comb(6,k)*comb(37,6-k)\n    print(f\"{k}個一致: {ways/total*100:.5f}%（約{total//max(ways,1):,}分の1）\")\nprint(f\"全組合せ {total:,}通り\")\nprint(\"3個一致以上をまとめた確率も、各確率の和で求められる\")"
   },
   {
    "name": "順列・組合せ・重複ありの数え上げ電卓",
    "code": "from math import comb,perm,factorial\nprint(\"10人から3人の順列 P(10,3) =\",perm(10,3))\nprint(\"10人から3人の組合せ C(10,3) =\",comb(10,3))\nprint(\"重複組合せ 5種から3個 H =\",comb(5+3-1,3))\nprint(\"同じ文字を含む並べ方 BANANA:\",factorial(6)//(factorial(3)*factorial(2)))\nprint(\"円順列 6人:\",factorial(6-1))\nprint(\"順序を区別するかで答えが大きく変わるのが要点\")\nprint(\"くじ引きの順番は結果に影響しないので組合せで数える\")"
   },
   {
    "name": "期待値と分散でゲームの損得を測る",
    "code": "outcomes=[(1000,0.1),(300,0.2),(0,0.5),(-500,0.2)]  # 損益と確率の仮定\nev=sum(v*p for v,p in outcomes)\nvar=sum(p*(v-ev)**2 for v,p in outcomes)\nprint(f\"期待値 {ev:.0f}円、標準偏差 {var**.5:.0f}円\")\nfor v,p in outcomes: print(f\"  {v:+}円 × {p:.0%} = {v*p:+.0f}\")\nprint(\"参加費が期待値を超えると、長期的には損な設計になる\")\nprint(\"標準偏差は『ブレの大きさ』で、期待値とは別に見る\")\nprint(\"期待値が同じでも分散が大きいほど結果のブレは大きい\")"
   },
   {
    "name": "2×2表からリスク比とオッズ比",
    "code": "# 架空の集計例。医療判断の材料にはしない\na,b=30,970    # 群A: 発生/非発生\nc,d=15,985    # 群B\nrisk_a=a/(a+b); risk_b=c/(c+d)\nprint(f\"群A 発生率{risk_a:.1%}、群B 発生率{risk_b:.1%}\")\nprint(f\"リスク比 {risk_a/risk_b:.2f}倍、リスク差 {(risk_a-risk_b)*100:.1f}ポイント\")\nodds_ratio=(a/b)/(c/d)\nprint(f\"オッズ比 {odds_ratio:.2f}\")\nprint(\"『2倍』でも絶対差は1.5ポイント。両方見るのが大切\")"
   }
  ]
 },
 "py32": {
  "label": "生活の実例：料理・家事",
  "items": [
   {
    "name": "レシピを人数分に換算して計量しやすく丸める",
    "code": "# デモ値を変えれば使えます\nbase_servings, target = 2, 5\nrecipe = {\"鶏肉(g)\": 200, \"醤油(大さじ)\": 2, \"砂糖(小さじ)\": 1.5, \"水(ml)\": 100}\nratio = target / base_servings\nfor name, amount in recipe.items():\n    scaled = amount * ratio\n    # 大さじ・小さじは0.25刻み、その他は5刻みに丸める\n    step = 0.25 if \"さじ\" in name else 5\n    rounded = round(scaled / step) * step\n    print(f\"{name}: {amount} → {rounded:g}\")\nprint(f\"{base_servings}人分を{target}人分に換算しました\")\n"
   },
   {
    "name": "冷蔵庫の在庫から作れる料理を不足数で順位付け",
    "code": "# デモ値を変えれば使えます\nfridge = {\"卵\", \"牛乳\", \"玉ねぎ\", \"じゃがいも\", \"チーズ\"}\nrecipes = {\"オムレツ\": {\"卵\", \"牛乳\", \"チーズ\"},\n           \"ポテトサラダ\": {\"じゃがいも\", \"卵\", \"きゅうり\"},\n           \"肉じゃが\": {\"じゃがいも\", \"玉ねぎ\", \"牛肉\", \"人参\"}}\nranked = []\nfor dish, needs in recipes.items():\n    missing = needs - fridge\n    ranked.append((len(missing), dish, missing))\nfor count, dish, missing in sorted(ranked):\n    print(dish, \"不足\", count, \"個\", sorted(missing) if missing else \"すぐ作れる\")\n"
   },
   {
    "name": "賞味期限が近い食材を残り日数で警告する",
    "code": "# デモ値を変えれば使えます（日付を今日に合わせてください）\nfrom datetime import date\ntoday = date(2026, 12, 16)\nfoods = [(\"牛乳\", date(2026, 12, 17)), (\"豆腐\", date(2026, 12, 20)),\n         (\"納豆\", date(2026, 12, 15)), (\"チーズ\", date(2027, 1, 10))]\nfor name, limit in sorted(foods, key=lambda x: x[1]):\n    days = (limit - today).days\n    mark = \"期限切れ\" if days < 0 else \"今日明日\" if days <= 1 else \"今週中\" if days <= 7 else \"余裕あり\"\n    print(f\"{name}: あと{days}日 [{mark}]\")\nprint(\"※表示は目安です。状態は自分で確認してください\")\n"
   },
   {
    "name": "複数レシピの買い物リストを食材ごとに合算する",
    "code": "# デモ値を変えれば使えます\nfrom collections import defaultdict\nmenus = [{\"玉ねぎ\": 2, \"卵\": 3, \"牛乳\": 1},\n         {\"玉ねぎ\": 1, \"卵\": 2, \"小麦粉\": 1},\n         {\"牛乳\": 1, \"チーズ\": 1}]\ntotal = defaultdict(int)\nfor menu in menus:\n    for item, qty in menu.items():\n        total[item] += qty\nfor item in sorted(total):\n    print(f\"{item}: {total[item]}個\")\nprint(\"品目数:\", len(total))\n"
   },
   {
    "name": "大さじ・カップ・ml・グラムを相互換算する",
    "code": "# デモ値を変えれば使えます\n# 密度(g/ml)は食材ごとの目安\ndensity = {\"水\": 1.0, \"小麦粉\": 0.55, \"砂糖\": 0.85, \"油\": 0.92}\ndef convert(food, tbsp):\n    ml = tbsp * 15\n    return ml, ml / 200, ml * density[food]\nfor food in density:\n    ml, cup, gram = convert(food, 4)\n    print(f\"{food} 大さじ4 = {ml}ml = {cup:.2f}カップ = 約{gram:.0f}g\")\nprint(\"大さじ1=15ml、小さじ1=5ml、1カップ=200ml\")\n"
   },
   {
    "name": "汁物の塩分濃度から塩の量を逆算する",
    "code": "# デモ値を変えれば使えます\nsoup_g = 1200          # 汁と具の合計重量(g)\ntarget_percent = 0.8   # 目標の塩分濃度(%)\nalready_g = 3.0        # 醤油などに含まれる塩分換算(g)\nneeded = soup_g * target_percent / 100\nadd_salt = max(0, needed - already_g)\nprint(f\"全体{soup_g}gで{target_percent}%なら塩分は{needed:.1f}g\")\nprint(f\"既に入っている分{already_g}gを引くと、足す塩は約{add_salt:.1f}g\")\nprint(f\"小さじ換算で約{add_salt/6:.2f}杯（塩小さじ1≒6g）\")\n"
   },
   {
    "name": "米の合数から炊飯の水量を求める",
    "code": "# デモ値を変えれば使えます\ndef water_ml(go, musenmai=False, softness=0):\n    # 米1合=180ml、水は体積の約1.2倍が目安\n    base = go * 180 * 1.2\n    if musenmai:\n        base *= 1.08          # 無洗米は少し多め\n    base *= 1 + softness * 0.03   # softness: -1硬め 0普通 1柔らかめ\n    return round(base)\nfor go in (1, 2, 3, 5):\n    print(f\"米{go}合: 普通米{water_ml(go)}ml / 無洗米{water_ml(go, True)}ml\")\nprint(\"柔らかめ3合:\", water_ml(3, softness=1), \"ml\")\n"
   },
   {
    "name": "コーヒーの粉と湯の比率から抽出量を設計する",
    "code": "# デモ値を変えれば使えます\ndef brew(cups, ratio=15):\n    water = cups * 160          # 1杯160ml\n    beans = water / ratio       # 粉:湯 = 1:ratio\n    return beans, water\nfor ratio, label in ((12, \"濃いめ\"), (15, \"標準\"), (17, \"あっさり\")):\n    beans, water = brew(2, ratio)\n    print(f\"{label}(1:{ratio}) 2杯分: 粉{beans:.1f}g 湯{water}ml\")\nbeans, water = brew(1)\nprint(f\"1杯標準: 粉{beans:.1f}g 湯{water}ml\")\n"
   },
   {
    "name": "パン生地のベーカーズパーセントを計算する",
    "code": "# デモ値を変えれば使えます\nflour = 300  # 粉を100%とする\ningredients = {\"水\": 195, \"塩\": 6, \"砂糖\": 15, \"バター\": 15, \"イースト\": 3}\nfor name, gram in ingredients.items():\n    print(f\"{name}: {gram}g = {gram/flour*100:.1f}%\")\nprint(f\"水分率(加水率): {ingredients['水']/flour*100:.0f}%\")\ntotal = flour + sum(ingredients.values())\nprint(f\"生地総量 {total}g、60g分割なら {total//60}個と余り{total%60}g\")\n"
   },
   {
    "name": "冷凍保存ラベルの日付と使い切り目安を作る",
    "code": "# デモ値を変えれば使えます\nfrom datetime import date, timedelta\ntoday = date(2026, 12, 16)\nfoods = {\"鶏肉\": 30, \"ご飯\": 30, \"食パン\": 14, \"茹で野菜\": 21}\nfor name, keep_days in foods.items():\n    limit = today + timedelta(days=keep_days)\n    print(f\"[{name}] 冷凍日 {today} / 使い切り目安 {limit}（{keep_days}日）\")\nprint(\"※目安です。保存状態により変わります\")\n"
   },
   {
    "name": "期限と使用量から食材の使い切り順を決める貪欲法",
    "code": "# デモ値を変えれば使えます\n# (食材, 残量g, 期限までの日数, 1回の使用量g)\nstock = [(\"ほうれん草\", 200, 2, 100), (\"人参\", 300, 7, 80),\n         (\"牛乳\", 500, 3, 200), (\"卵\", 240, 5, 60)]\n# 期限が近く、残量が多いものから優先\norder = sorted(stock, key=lambda x: (x[2], -x[1]))\nfor name, amount, days, per in order:\n    times = amount / per\n    print(f\"{name}: あと{days}日・{amount}g → {times:.1f}回分を優先使用\")\n"
   },
   {
    "name": "調味料の残量からあと何回作れるか数える",
    "code": "# デモ値を変えれば使えます\nstock_ml = {\"醤油\": 450, \"みりん\": 280, \"酢\": 120}\nper_cooking = {\"醤油\": 30, \"みりん\": 30, \"酢\": 15}  # 1回の使用量\nlimits = {}\nfor name in stock_ml:\n    limits[name] = stock_ml[name] // per_cooking[name]\n    print(f\"{name}: 残り{stock_ml[name]}ml → {limits[name]}回分\")\nbottleneck = min(limits, key=limits.get)\nprint(f\"一番先になくなるのは{bottleneck}（{limits[bottleneck]}回分）\")\n"
   },
   {
    "name": "料理の工程を並行させて最短の段取りを求める",
    "code": "# デモ値を変えれば使えます\n# 工程: (名前, 分, 先に終わらせる工程)\ntasks = [(\"米を研ぐ\", 5, []), (\"炊飯\", 40, [\"米を研ぐ\"]),\n         (\"野菜を切る\", 10, []), (\"炒める\", 12, [\"野菜を切る\"]),\n         (\"味噌汁\", 8, [\"野菜を切る\"]), (\"盛り付け\", 3, [\"炊飯\", \"炒める\", \"味噌汁\"])]\nfinish = {}\nfor name, minutes, deps in tasks:\n    start = max([finish[d] for d in deps], default=0)\n    finish[name] = start + minutes\n    print(f\"{name}: {start}分〜{finish[name]}分\")\nprint(f\"全部で{max(finish.values())}分（順番にやると{sum(t[1] for t in tasks)}分）\")\n"
   }
  ]
 },
 "py33": {
  "label": "生活の実例：旅行・乗り物",
  "items": [
   {
    "name": "休憩を含めた到着時刻を逆算するドライブ計算",
    "code": "# デモ値を変えれば使えます\nfrom datetime import datetime, timedelta\ndistance_km, speed = 320, 80       # 距離と平均速度km/h\ndrive = distance_km / speed\nrests = int(drive // 2)            # 2時間ごとに15分休憩\ntotal = timedelta(hours=drive, minutes=rests * 15)\ndepart = datetime(2026, 12, 20, 8, 0)\nprint(f\"運転{drive:.1f}時間＋休憩{rests}回 → 合計{total}\")\nprint(\"8:00出発なら到着\", (depart + total).strftime(\"%H:%M\"))\narrive_by = datetime(2026, 12, 20, 15, 0)\nprint(\"15:00到着なら出発は\", (arrive_by - total).strftime(\"%H:%M\"), \"まで\")\n"
   },
   {
    "name": "緯度経度から2地点の方位角を求める",
    "code": "# デモ値を変えれば使えます（東京駅→大阪駅の例）\nimport math\ndef bearing(lat1, lon1, lat2, lon2):\n    p1, p2 = math.radians(lat1), math.radians(lat2)\n    dl = math.radians(lon2 - lon1)\n    y = math.sin(dl) * math.cos(p2)\n    x = math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)\n    return (math.degrees(math.atan2(y, x)) + 360) % 360\ndeg = bearing(35.681, 139.767, 34.702, 135.496)\nnames = [\"北\", \"北東\", \"東\", \"南東\", \"南\", \"南西\", \"西\", \"北西\"]\nprint(f\"方位角 {deg:.0f}度（{names[round(deg/45) % 8]}の方向）\")\n"
   },
   {
    "name": "緯度経度から直線距離をハバーサインで求める",
    "code": "# デモ値を変えれば使えます（東京→名古屋の例）\nimport math\ndef distance_km(lat1, lon1, lat2, lon2):\n    R = 6371\n    p1, p2 = math.radians(lat1), math.radians(lat2)\n    dp = math.radians(lat2 - lat1)\n    dl = math.radians(lon2 - lon1)\n    a = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2\n    return 2 * R * math.asin(math.sqrt(a))\nd = distance_km(35.681, 139.767, 35.170, 136.882)\nprint(f\"直線距離 約{d:.0f}km\")\nprint(f\"時速80kmなら約{d/80:.1f}時間（道路距離はこれより長くなります）\")\n"
   },
   {
    "name": "荷物を機内持ち込みと預けに上限内で振り分ける",
    "code": "# デモ値を変えれば使えます\nitems = [(\"カメラ\", 1.8), (\"衣類\", 4.5), (\"本\", 2.2), (\"靴\", 1.1),\n         (\"お土産\", 3.0), (\"PC\", 1.6), (\"洗面具\", 0.8)]\ncarry_limit, checked_limit = 7.0, 20.0\ncarry, checked = [], []\nfor name, kg in sorted(items, key=lambda x: -x[1]):\n    if sum(k for _, k in carry) + kg <= carry_limit:\n        carry.append((name, kg))\n    else:\n        checked.append((name, kg))\nprint(\"機内:\", carry, f\"計{sum(k for _,k in carry):.1f}kg\")\nprint(\"預け:\", checked, f\"計{sum(k for _,k in checked):.1f}kg\")\nprint(\"預け上限内:\", sum(k for _, k in checked) <= checked_limit)\n"
   },
   {
    "name": "観光地を近い順に巡るルートを貪欲法で作る",
    "code": "# デモ値を変えれば使えます（座標はkm単位の位置）\nimport math\nspots = {\"駅\": (0, 0), \"城\": (2, 3), \"庭園\": (5, 1), \"市場\": (3, -2), \"展望台\": (6, 5)}\ncurrent, route, total = \"駅\", [\"駅\"], 0.0\nrest = set(spots) - {\"駅\"}\nwhile rest:\n    nxt = min(rest, key=lambda s: math.dist(spots[current], spots[s]))\n    total += math.dist(spots[current], spots[nxt])\n    route.append(nxt); rest.remove(nxt); current = nxt\nprint(\" → \".join(route))\nprint(f\"総移動 約{total:.1f}km（近い順の簡易ルート）\")\n"
   },
   {
    "name": "坂の勾配パーセントと獲得標高を計算する",
    "code": "# デモ値を変えれば使えます\nsegments = [(800, 40), (1200, -25), (500, 60), (2000, 10)]  # (距離m, 高低差m)\ntotal_up = 0\nfor dist, diff in segments:\n    grade = diff / dist * 100\n    if diff > 0:\n        total_up += diff\n    print(f\"{dist}mで{diff:+}m → 勾配{grade:+.1f}%（約{abs(100/grade) if grade else 0:.0f}分の1）\")\nprint(f\"獲得標高 合計{total_up}m\")\n"
   },
   {
    "name": "自転車のギア比とケイデンスから速度を求める",
    "code": "# デモ値を変えれば使えます\nimport math\nwheel_m = 2.10           # 700x25Cタイヤの外周(m)\ndef speed_kmh(chainring, cog, cadence):\n    gear_ratio = chainring / cog\n    return gear_ratio * wheel_m * cadence * 60 / 1000\nfor cog in (28, 21, 16, 12):\n    print(f\"前50T×後{cog}T ケイデンス80 → {speed_kmh(50, cog, 80):.1f}km/h\")\nprint(f\"ギア比 50/16 = {50/16:.2f}\")\n"
   },
   {
    "name": "定期券が何回乗れば元が取れるか計算する",
    "code": "# デモ値を変えれば使えます\nimport math\none_way = 320\npasses = {\"1か月\": 11520, \"3か月\": 32830, \"6か月\": 62210}\nfor name, price in passes.items():\n    rides = math.ceil(price / (one_way * 2))\n    print(f\"{name}定期 {price:,}円 → 往復{rides}日分で元が取れる\")\nweekdays = 20\nprint(f\"月{weekdays}日通う場合の通常運賃: {one_way*2*weekdays:,}円/月\")\n"
   },
   {
    "name": "駐車料金を時間帯上限つきで計算する",
    "code": "# デモ値を変えれば使えます\nfrom datetime import datetime, timedelta\ndef parking_fee(start, end, per_30=200, day_max=1200):\n    fee, t = 0, start\n    while t < end:\n        day_end = (t + timedelta(days=1)).replace(hour=0, minute=0)\n        chunk_end = min(end, day_end)\n        minutes = (chunk_end - t).total_seconds() / 60\n        units = -(-int(minutes) // 30)      # 30分単位で切り上げ\n        fee += min(units * per_30, day_max) # 1日上限\n        t = chunk_end\n    return fee\ns = datetime(2026, 12, 20, 10, 0)\nfor hours in (1, 3, 8, 26):\n    print(f\"{hours}時間駐車 → {parking_fee(s, s + timedelta(hours=hours)):,}円\")\n"
   },
   {
    "name": "レンタカー料金プランの最安の組み合わせを探す",
    "code": "# デモ値を変えれば使えます\nplans = [(6, 5500), (12, 7700), (24, 9900)]   # (時間, 円)\ndef best(hours):\n    # 動的計画法: h時間以上をカバーする最安値\n    dp = [0] + [10**9] * (hours + 24)\n    for h in range(len(dp)):\n        for ph, price in plans:\n            nh = min(h + ph, len(dp) - 1)\n            dp[nh] = min(dp[nh], dp[h] + price)\n    return min(dp[hours:])\nfor h in (5, 10, 20, 30, 50):\n    print(f\"{h}時間借りるなら最安 {best(h):,}円\")\n"
   },
   {
    "name": "時刻表から次のバスを二分探索で探す",
    "code": "# デモ値を変えれば使えます\nimport bisect\ntimetable = [\"7:05\", \"7:25\", \"7:50\", \"8:15\", \"8:45\", \"9:20\", \"10:00\"]\ndef to_min(t):\n    h, m = map(int, t.split(\":\"))\n    return h * 60 + m\nminutes = [to_min(t) for t in timetable]\nnow = \"8:20\"\ni = bisect.bisect_left(minutes, to_min(now))\nif i < len(timetable):\n    print(f\"現在{now} → 次は{timetable[i]}発（あと{minutes[i]-to_min(now)}分）\")\n    print(\"その次:\", timetable[i+1] if i + 1 < len(timetable) else \"なし\")\nelse:\n    print(\"本日の運行は終了しました\")\n"
   },
   {
    "name": "歩数と歩幅から距離と所要時間を求める",
    "code": "# デモ値を変えれば使えます\nsteps, stride_cm = 8500, 68\ndistance_m = steps * stride_cm / 100\nprint(f\"{steps}歩 × 歩幅{stride_cm}cm = {distance_m/1000:.2f}km\")\nfor speed in (3, 4, 5):   # km/h\n    print(f\"時速{speed}kmなら約{distance_m/1000/speed*60:.0f}分\")\ntarget_km = 10\nprint(f\"{target_km}km歩くには約{target_km*1000/(stride_cm/100):,.0f}歩\")\n"
   },
   {
    "name": "渋滞区間の速度低下が到着に与える遅れを計算する",
    "code": "# デモ値を変えれば使えます\nsegments = [(\"市街地\", 12, 35), (\"高速\", 90, 95), (\"渋滞区間\", 15, 18), (\"山道\", 25, 40)]\ntotal_min = 0\nfor name, km, kmh in segments:\n    minutes = km / kmh * 60\n    total_min += minutes\n    print(f\"{name}: {km}kmを時速{kmh}km → {minutes:.0f}分\")\nnormal = sum(km / (95 if name == \"渋滞区間\" else kmh) * 60\n             for name, km, kmh in segments)\nprint(f\"合計{total_min:.0f}分（渋滞がなければ{normal:.0f}分、遅れ{total_min-normal:.0f}分）\")\n"
   }
  ]
 },
 "py34": {
  "label": "生活の実例：お金・節約",
  "items": [
   {
    "name": "ポイントの有効期限切れを予測して警告する",
    "code": "# デモ値を変えれば使えます\nfrom datetime import date\ntoday = date(2026, 12, 16)\npoints = [(\"A店\", 1200, date(2026, 12, 31)), (\"Bカード\", 8500, date(2027, 3, 31)),\n          (\"Cモール\", 300, date(2026, 12, 20))]\nfor name, pt, limit in sorted(points, key=lambda x: x[2]):\n    days = (limit - today).days\n    print(f\"{name}: {pt:,}pt 期限まで{days}日\" + (\" ← 近い\" if days <= 30 else \"\"))\nprint(f\"合計 {sum(p for _,p,_ in points):,}pt\")\n"
   },
   {
    "name": "目標額までの積立月額を逆算する",
    "code": "# デモ値を変えれば使えます\nimport math\ngoal, months, saved = 600000, 24, 120000\nneed = goal - saved\nmonthly = math.ceil(need / months)\nprint(f\"目標{goal:,}円・現在{saved:,}円・{months}か月\")\nprint(f\"毎月{monthly:,}円積み立てると{monthly*months:,}円（合計{saved+monthly*months:,}円）\")\nfor m in (12, 18, 36):\n    print(f\"  {m}か月なら月{math.ceil(need/m):,}円\")\nprint(\"※利息は含めていません\")\n"
   },
   {
    "name": "ローン返済額と総支払額を元利均等で計算する",
    "code": "# デモ値を変えれば使えます\nprincipal, annual_rate, years = 2000000, 0.025, 5\nn = years * 12\nr = annual_rate / 12\nmonthly = principal * r / (1 - (1 + r) ** -n)\nprint(f\"借入{principal:,}円・年利{annual_rate*100}%・{years}年\")\nprint(f\"毎月返済 約{monthly:,.0f}円 / 総支払 約{monthly*n:,.0f}円\")\nprint(f\"利息分 約{monthly*n-principal:,.0f}円\")\nprint(\"※手数料等は含みません。契約条件を確認してください\")\n"
   },
   {
    "name": "割り勘の端数を1円単位で公平に配分する",
    "code": "# デモ値を変えれば使えます\ntotal, people = 10000, 3\nbase, remainder = divmod(total, people)\nshares = [base + 1 if i < remainder else base for i in range(people)]\nprint(f\"{total:,}円を{people}人で割ると {shares}円\")\nprint(\"合計チェック:\", sum(shares))\n# 傾斜配分（幹事多め等）の例\nweights = [1.2, 1, 1, 0.8]\nraw = [total * w / sum(weights) for w in weights]\nrounded = [round(x / 100) * 100 for x in raw]\nprint(\"傾斜配分(100円丸め):\", rounded, \"合計\", sum(rounded))\n"
   },
   {
    "name": "お釣りの硬貨・紙幣の枚数を最小化する",
    "code": "# デモ値を変えれば使えます\ndef change(amount):\n    coins = [10000, 5000, 1000, 500, 100, 50, 10, 5, 1]\n    result = {}\n    for coin in coins:\n        result[coin], amount = divmod(amount, coin)\n    return {k: v for k, v in result.items() if v}\npaid, price = 5000, 2378\nprint(f\"{price:,}円に{paid:,}円払うとお釣り{paid-price:,}円\")\nfor coin, count in change(paid - price).items():\n    print(f\"  {coin:,}円 × {count}\")\n"
   },
   {
    "name": "封筒予算の残額ペースを日割りで判定する",
    "code": "# デモ値を変えれば使えます\nenvelopes = {\"食費\": (40000, 26500), \"外食\": (10000, 8200), \"日用品\": (8000, 3100)}\nday, month_days = 16, 31\nfor name, (budget, spent) in envelopes.items():\n    pace = budget * day / month_days\n    left = budget - spent\n    print(f\"{name}: 残り{left:,}円（{month_days-day}日で1日{left/(month_days-day):,.0f}円）\"\n          + (\" ペース超過\" if spent > pace else \" 順調\"))\n"
   },
   {
    "name": "値上げ率と家計への年間影響を計算する",
    "code": "# デモ値を変えれば使えます\nitems = [(\"牛乳\", 218, 238, 12), (\"卵\", 248, 298, 8), (\"米5kg\", 1980, 2480, 2)]\ntotal_diff = 0\nfor name, old, new, per_month in items:\n    rate = (new - old) / old * 100\n    yearly = (new - old) * per_month * 12\n    total_diff += yearly\n    print(f\"{name}: {old}円→{new}円（+{rate:.1f}%）月{per_month}個で年+{yearly:,}円\")\nprint(f\"合計の年間影響 +{total_diff:,}円\")\n"
   },
   {
    "name": "新品と中古を1年あたりのコストで比べる",
    "code": "# デモ値を変えれば使えます\noptions = [(\"新品\", 120000, 8), (\"中古A\", 65000, 4), (\"中古B\", 42000, 2.5)]\nfor name, price, life_years in options:\n    print(f\"{name}: {price:,}円・使える期間{life_years}年 → 1年あたり{price/life_years:,.0f}円\")\nprint(\"※保証・状態・修理費は別途考える必要があります\")\nbest = min(options, key=lambda o: o[1] / o[2])\nprint(f\"単純比較で最も割安なのは{best[0]}です\")\nprint(\"長く使う物ほど1年あたりで比べると差が見えます\")\n"
   },
   {
    "name": "修理と買い替えを残り寿命のコストで比べる",
    "code": "# デモ値を変えれば使えます\nrepair_cost, extra_years = 28000, 3\nnew_price, new_life = 98000, 8\nprint(f\"修理: {repair_cost:,}円で{extra_years}年延命 → 1年{repair_cost/extra_years:,.0f}円\")\nprint(f\"買替: {new_price:,}円で{new_life}年 → 1年{new_price/new_life:,.0f}円\")\njudge = \"修理\" if repair_cost / extra_years < new_price / new_life else \"買い替え\"\nprint(f\"単純比較では{judge}が割安（性能・電気代の差は除く）\")\nprint(\"修理保証の期間も判断材料になります\")\n"
   },
   {
    "name": "税込価格から消費税額を税率別に逆算する",
    "code": "# デモ値を変えれば使えます\nitems = [(\"食品\", 3240, 8), (\"日用品\", 1650, 10), (\"書籍\", 1320, 10)]\ntotal_tax = 0\nfor name, included, rate in items:\n    tax = included * rate / (100 + rate)\n    total_tax += tax\n    print(f\"{name}: 税込{included:,}円（{rate}%）→ 税抜{included-tax:,.0f}円・税{tax:,.0f}円\")\nprint(f\"消費税の合計 約{total_tax:,.0f}円\")\n"
   },
   {
    "name": "外貨両替の手数料込み実効レートを計算する",
    "code": "# デモ値を変えれば使えます\nyen = 100000\nmarket_rate = 155.0      # 1ドル=155円の市場レート例\nshops = {\"銀行\": (158.5, 0), \"空港\": (160.2, 0), \"カード\": (155.8, 0)}\nfor name, (rate, fee) in shops.items():\n    dollars = (yen - fee) / rate\n    loss = yen / market_rate - dollars\n    print(f\"{name}: レート{rate}円 → {dollars:.2f}ドル（市場比 -{loss:.2f}ドル）\")\nprint(\"※レートは例です。実際の表示で確認してください\")\n"
   },
   {
    "name": "賃貸の初期費用と月割り実質家賃を求める",
    "code": "# デモ値を変えれば使えます\nrent = 75000\ninitial = {\"敷金(1か月)\": rent, \"礼金(1か月)\": rent, \"仲介手数料(0.55か月)\": rent * 0.55,\n           \"火災保険\": 20000, \"鍵交換\": 15000, \"前家賃\": rent}\ntotal = sum(initial.values())\nfor name, yen in initial.items():\n    print(f\"{name}: {yen:,.0f}円\")\nprint(f\"初期費用合計 {total:,.0f}円\")\nprint(f\"2年住むと初期費用の月割り {total/24:,.0f}円 → 実質月額 約{rent+total/24:,.0f}円\")\n"
   },
   {
    "name": "光熱費を前年同月と比べ使用量と単価に分解する",
    "code": "# デモ値を変えれば使えます\nlast = {\"使用量\": 280, \"金額\": 8400}\nthis = {\"使用量\": 310, \"金額\": 10230}\nfor label, d in ((\"前年\", last), (\"今年\", this)):\n    print(f\"{label}: {d['使用量']}kWh {d['金額']:,}円 単価{d['金額']/d['使用量']:.1f}円/kWh\")\ndiff = this[\"金額\"] - last[\"金額\"]\nvolume_effect = (this[\"使用量\"] - last[\"使用量\"]) * last[\"金額\"] / last[\"使用量\"]\nprint(f\"差額{diff:+,}円のうち、使用量増の影響 約{volume_effect:,.0f}円、\"\n      f\"単価上昇の影響 約{diff-volume_effect:,.0f}円\")\n"
   },
   {
    "name": "貯金箱の硬貨を集計して目標まであと何枚か出す",
    "code": "# デモ値を変えれば使えます\ncoins = {500: 23, 100: 41, 50: 18, 10: 67, 5: 12, 1: 34}\ntotal = sum(coin * count for coin, count in coins.items())\nfor coin in sorted(coins, reverse=True):\n    print(f\"{coin}円 × {coins[coin]}枚 = {coin*coins[coin]:,}円\")\ngoal = 30000\nprint(f\"合計 {total:,}円 / 目標{goal:,}円まであと{goal-total:,}円\")\nprint(f\"500円玉だけならあと{-(-(goal-total)//500)}枚\")\n"
   }
  ]
 },
 "py35": {
  "label": "実用ツール：チラシ・価格情報の整理（作例）",
  "items": [
   {
    "name": "サンプルHTMLから商品名と価格を正規表現で抽出する",
    "code": "# 作例のサンプルHTMLで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nimport re\nhtml = \"\"\"<div class=\"item\"><span class=\"name\">牛乳1L</span><span class=\"price\">198円</span></div>\n<div class=\"item\"><span class=\"name\">卵10個</span><span class=\"price\">248円</span></div>\n<div class=\"item\"><span class=\"name\">食パン</span><span class=\"price\">128円</span></div>\"\"\"\npattern = r'class=\"name\">([^<]+)</span><span class=\"price\">([\\d,]+)円'\nfor name, price in re.findall(pattern, html):\n    print(name, int(price.replace(\",\", \"\")), \"円\")\nprint(\"抽出件数:\", len(re.findall(pattern, html)))\n"
   },
   {
    "name": "HTMLParserでタグ構造からチラシ商品を取り出す",
    "code": "# 作例のサンプルHTMLで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nfrom html.parser import HTMLParser\nclass ChirashiParser(HTMLParser):\n    def __init__(self):\n        super().__init__(); self.current = None; self.items = []; self.buf = \"\"\n    def handle_starttag(self, tag, attrs):\n        cls = dict(attrs).get(\"class\", \"\")\n        if cls in (\"name\", \"price\"):\n            self.current = cls; self.buf = \"\"\n    def handle_data(self, data):\n        if self.current: self.buf += data\n    def handle_endtag(self, tag):\n        if self.current == \"name\": self.items.append([self.buf.strip(), None])\n        elif self.current == \"price\" and self.items:\n            self.items[-1][1] = int(self.buf.replace(\"円\", \"\").strip())\n        self.current = None\nparser = ChirashiParser()\nparser.feed('<p class=\"name\">豚こま肉</p><p class=\"price\">98円</p><p class=\"name\">白菜</p><p class=\"price\">158円</p>')\nfor name, price in parser.items:\n    print(name, price, \"円\")\n"
   },
   {
    "name": "チラシの掲載期間を抽出して残り日数を出す",
    "code": "# 作例のサンプルHTMLで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nimport re\nfrom datetime import date\nhtml = \"<h2>特売期間 12月17日(水)〜12月20日(土)</h2>\"\nm = re.search(r\"(\\d+)月(\\d+)日.*?〜(\\d+)月(\\d+)日\", html)\nstart = date(2026, int(m.group(1)), int(m.group(2)))\nend = date(2026, int(m.group(3)), int(m.group(4)))\ntoday = date(2026, 12, 18)\nprint(f\"期間 {start} 〜 {end}（{(end-start).days+1}日間）\")\nprint(f\"今日{today}から終了まであと{(end-today).days}日\")\n"
   },
   {
    "name": "複数店舗のチラシから同商品の最安値を比べる",
    "code": "# 作例データで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nshops = {\"Aスーパー\": {\"牛乳\": 198, \"卵\": 248, \"米5kg\": 3280},\n         \"Bマート\": {\"牛乳\": 188, \"卵\": 258, \"米5kg\": 3180},\n         \"Cストア\": {\"牛乳\": 205, \"卵\": 238, \"米5kg\": 3380}}\nfor item in (\"牛乳\", \"卵\", \"米5kg\"):\n    best_shop = min(shops, key=lambda s: shops[s][item])\n    prices = [shops[s][item] for s in shops]\n    print(f\"{item}: 最安{best_shop} {min(prices):,}円（最高との差{max(prices)-min(prices):,}円）\")\n"
   },
   {
    "name": "通常価格と特売価格から値引き率を計算する",
    "code": "# 作例データで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nitems = [(\"牛乳\", 238, 198), (\"鶏むね肉\", 128, 88), (\"洗剤\", 498, 398), (\"りんご\", 180, 150)]\nfor name, regular, sale in sorted(items, key=lambda x: x[2]/x[1]):\n    rate = (1 - sale / regular) * 100\n    print(f\"{name}: {regular}円→{sale}円 値引き率{rate:.0f}%（{regular-sale}円引き）\")\nbest = max(items, key=lambda x: 1 - x[2] / x[1])\nprint(f\"値引き率が一番大きいのは{best[0]}です\")\n"
   },
   {
    "name": "容量表記を読み取って100gあたり単価で比べる",
    "code": "# 作例のサンプルHTMLで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nimport re\nhtml = '<li>豚こま肉 300g 294円</li><li>豚こま肉 500g 445円</li><li>豚こま肉 1kg 780円</li>'\nfor gram_text, price in re.findall(r\"([\\d.]+(?:g|kg)) (\\d+)円\", html):\n    gram = float(gram_text[:-2]) * 1000 if gram_text.endswith(\"kg\") else float(gram_text[:-1])\n    print(f\"{gram_text} {price}円 → 100gあたり{int(price)/gram*100:.1f}円\")\nprint(\"大きい容量ほど単価が下がるか、数字で確かめられます\")\n"
   },
   {
    "name": "買い物リストとチラシ商品を照合して買い回りを計画する",
    "code": "# 作例データで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nwant = [\"牛乳\", \"卵\", \"豆腐\", \"納豆\", \"チーズ\"]\nchirashi = {\"Aスーパー\": {\"牛乳\": 198, \"豆腐\": 68, \"納豆\": 88},\n            \"Bマート\": {\"卵\": 238, \"牛乳\": 188, \"チーズ\": 298}}\nfor item in want:\n    offers = {s: d[item] for s, d in chirashi.items() if item in d}\n    if offers:\n        best = min(offers, key=offers.get)\n        print(f\"{item}: {best}で{offers[best]}円\")\n    else:\n        print(f\"{item}: チラシに掲載なし\")\n"
   },
   {
    "name": "価格履歴から今が底値圏かどうかを判定する",
    "code": "# 作例データで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nhistory = [238, 228, 248, 218, 238, 228, 208]   # 牛乳の週ごとの価格、最後が今週\ntoday = history[-1]\nlowest, average = min(history), sum(history) / len(history)\nprint(f\"今週{today}円 / 過去最安{lowest}円 / 平均{average:.0f}円\")\nprint(\"判定:\", \"底値圏\" if today <= lowest * 1.03 else \"平均以下\" if today < average else \"高め\")\nprint(f\"平均より{average-today:.0f}円安い\" if today < average else \"買い急がない手もあります\")\n"
   },
   {
    "name": "商品名のキーワードでカテゴリへ自動分類する",
    "code": "# 作例データで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nrules = {\"精肉\": [\"豚\", \"牛\", \"鶏\"], \"青果\": [\"白菜\", \"りんご\", \"人参\"],\n         \"日配\": [\"牛乳\", \"卵\", \"豆腐\"], \"日用品\": [\"洗剤\", \"ティッシュ\"]}\nitems = [\"豚こま肉\", \"白菜\", \"牛乳1L\", \"洗濯洗剤\", \"りんご\", \"卵10個\", \"謎の商品\"]\nfor item in items:\n    category = next((c for c, keys in rules.items() if any(k in item for k in keys)), \"その他\")\n    print(f\"{item} → {category}\")\n"
   },
   {
    "name": "同じ商品の重複掲載を最安値だけ残して除去する",
    "code": "# 作例データで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nrows = [(\"牛乳\", 198), (\"卵\", 248), (\"牛乳\", 188), (\"食パン\", 128), (\"卵\", 258), (\"牛乳\", 205)]\nbest = {}\nfor name, price in rows:\n    if name not in best or price < best[name]:\n        best[name] = price\nfor name, price in sorted(best.items()):\n    print(f\"{name}: {price}円\")\nprint(f\"{len(rows)}件 → 重複除去後{len(best)}件\")\n"
   },
   {
    "name": "ポイント還元込みの実質価格でチラシを比べる",
    "code": "# 作例データで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\noffers = [(\"Aスーパー\", 198, 1), (\"Bマート\", 188, 0), (\"Cストア\", 205, 10)]  # 店,価格,還元%\nfor shop, price, point_rate in offers:\n    real = price * (1 - point_rate / 100)\n    print(f\"{shop}: 表示{price}円 ポイント{point_rate}% → 実質{real:.0f}円\")\nprint(\"※ポイントは使い切れる場合のみ現金同等です\")\nprint(\"期限切れで失効するポイントは実質価格に入れないのが安全です\")\n"
   },
   {
    "name": "2個で○円などのまとめ買い条件を1個単価に直す",
    "code": "# 作例のサンプルHTMLで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nimport re\nhtml = \"<li>ヨーグルト 1個98円 2個で170円</li><li>プリン 1個120円 3個で300円</li>\"\nfor name, single, count, bundle in re.findall(r\"(\\S+) 1個(\\d+)円 (\\d+)個で(\\d+)円\", html):\n    per = int(bundle) / int(count)\n    print(f\"{name}: 1個{single}円 / {count}個まとめで1個{per:.0f}円（{int(single)-per:.0f}円お得）\")\nprint(\"食べきれる量かどうかも合わせて考えましょう\")\n"
   },
   {
    "name": "今日有効なチラシだけを期間で絞り込む",
    "code": "# 作例データで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nfrom datetime import date\ntoday = date(2026, 12, 18)\nflyers = [(\"Aスーパー\", date(2026,12,17), date(2026,12,20)),\n          (\"Bマート\", date(2026,12,14), date(2026,12,16)),\n          (\"Cストア\", date(2026,12,19), date(2026,12,21))]\nfor shop, start, end in flyers:\n    state = \"開催中\" if start <= today <= end else \"終了\" if today > end else \"近日開始\"\n    print(f\"{shop}: {start}〜{end} [{state}]\")\n"
   },
   {
    "name": "整理したチラシ価格をCSV文字列に書き出す",
    "code": "# 作例データで完走します。実アクセスはしません\n# 注意: 対象URLは利用者が入れ、利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\nimport csv, io\nrows = [(\"Aスーパー\",\"牛乳\",198,\"2026-12-20\"), (\"Bマート\",\"牛乳\",188,\"2026-12-19\"),\n        (\"Aスーパー\",\"卵\",248,\"2026-12-20\")]\nbuf = io.StringIO()\nwriter = csv.writer(buf)\nwriter.writerow([\"店舗\", \"商品\", \"価格\", \"期限\"])\nwriter.writerows(rows)\nprint(buf.getvalue())\nprint(\"この文字列をファイルに保存すれば表計算ソフトで開けます\")\n"
   },
   {
    "name": "チラシ取得の作法を守るアクセス計画を立てる",
    "code": "# 作例です。実アクセスはしません（URLは利用者が入れる形）\n# 注意: 利用規約とrobots.txtを確認し、アクセス間隔を空け、大量取得はしないこと\ntarget_url = \"https://example.invalid/chirashi\"   # 利用者が対象URLを入れる場所\npages = 3\ninterval_sec = 5    # 1ページごとに最低これだけ空ける想定\nprint(f\"対象: {target_url}\")\nprint(\"手順: 1)利用規約を確認 2)robots.txtで許可を確認 3)間隔を空けて取得\")\nprint(f\"{pages}ページなら最低でも{(pages-1)*interval_sec}秒かけてゆっくり取得します\")\nprint(\"取得できない・禁止されている場合は取得しません\")\n# 実際に取得する場合は urllib.request を使い、失敗したら再試行を繰り返さないこと\n"
   }
  ]
 },
 "py36": {
  "label": "図鑑：乗り物（作例）",
  "items": [
   {
    "name": "乗り物図鑑をキーワードで横断検索する",
    "code": "# 作例データ（一般知識レベルの目安）です。デモ値を変えれば使えます\nvehicles = [(\"新幹線\", \"鉄道\", \"高速で都市を結ぶ\"), (\"路線バス\", \"自動車\", \"街の中を走る\"),\n            (\"貨物船\", \"船\", \"海で荷物を運ぶ\"), (\"旅客機\", \"飛行機\", \"空を飛んで人を運ぶ\"),\n            (\"自転車\", \"人力\", \"ペダルをこいで進む\")]\nkeyword = \"運ぶ\"\nhits = [v for v in vehicles if keyword in v[0] or keyword in v[1] or keyword in v[2]]\nprint(f\"「{keyword}」の検索結果 {len(hits)}件\")\nfor name, kind, desc in hits:\n    print(f\"- {name}（{kind}）: {desc}\")\n"
   },
   {
    "name": "用途で絞り込んで速い順に並べる乗り物図鑑",
    "code": "# 作例データ（速度は一般的な目安）です。デモ値を変えれば使えます\nvehicles = [(\"自転車\", \"個人移動\", 20), (\"路線バス\", \"旅客\", 60), (\"新幹線\", \"旅客\", 300),\n            (\"旅客機\", \"旅客\", 900), (\"貨物船\", \"貨物\", 40), (\"トラック\", \"貨物\", 90)]\nuse = \"旅客\"\nselected = sorted([v for v in vehicles if v[1] == use], key=lambda v: -v[2])\nprint(f\"用途「{use}」の乗り物を速い順に\")\nfor name, _, speed in selected:\n    print(f\"{name}: 時速約{speed}km\")\n"
   },
   {
    "name": "乗り物の全長を文字バーで大きさ比較する",
    "code": "# 作例データ（全長は代表的な目安）です。デモ値を変えれば使えます\nvehicles = [(\"自転車\", 1.8), (\"乗用車\", 4.7), (\"路線バス\", 11), (\"新幹線1両\", 25), (\"旅客機\", 70)]\nmax_len = max(length for _, length in vehicles)\nfor name, length in sorted(vehicles, key=lambda v: v[1]):\n    bar = \"#\" * max(1, round(length / max_len * 40))\n    print(f\"{name:8s} {length:5.1f}m {bar}\")\nprint(\"旅客機は自転車の約39倍の長さです\")\nprint(\"バーの長さは全長に比例させています\")\n"
   },
   {
    "name": "乗り物の定員ランキングを作る",
    "code": "# 作例データ（定員は代表的な目安）です。デモ値を変えれば使えます\nvehicles = [(\"乗用車\", 5), (\"路線バス\", 70), (\"新幹線16両\", 1300),\n            (\"旅客機\", 400), (\"フェリー\", 800), (\"自転車\", 1)]\nranked = sorted(vehicles, key=lambda v: -v[1])\nfor rank, (name, capacity) in enumerate(ranked, 1):\n    print(f\"{rank}位 {name}: 約{capacity}人\")\nprint(f\"最大は最小の{ranked[0][1]//ranked[-1][1]}倍の定員です\")\nprint(\"定員は車両や機種によって変わります\")\n"
   },
   {
    "name": "説明文から乗り物を当てる図鑑クイズ",
    "code": "# 作例データです。デモ値を変えれば使えます\nimport random\nquiz = [(\"線路の上を高速で走る日本の列車\", \"新幹線\"),\n        (\"海の上を進み、港と港を結ぶ\", \"船\"),\n        (\"翼で空を飛び、滑走路で離着陸する\", \"飛行機\"),\n        (\"ペダルをこぐ人力の乗り物\", \"自転車\")]\nrng = random.Random(7)\norder = rng.sample(quiz, len(quiz))\nfor i, (question, answer) in enumerate(order, 1):\n    print(f\"第{i}問: {question}\")\n    print(f\"  答え: {answer}\")\n"
   },
   {
    "name": "乗り物の分類ツリーを再帰で表示する",
    "code": "# 作例データです。デモ値を変えれば使えます\ntree = {\"陸\": {\"鉄道\": [\"新幹線\", \"路面電車\"], \"自動車\": [\"バス\", \"トラック\"]},\n        \"海\": {\"船\": [\"フェリー\", \"貨物船\"]},\n        \"空\": {\"飛行機\": [\"旅客機\", \"貨物機\"], \"ヘリコプター\": [\"救急ヘリ\"]}}\ndef show(node, depth=0):\n    if isinstance(node, dict):\n        for key, child in node.items():\n            print(\"  \" * depth + \"- \" + key)\n            show(child, depth + 1)\n    else:\n        for item in node:\n            print(\"  \" * depth + \"・\" + item)\nshow(tree)\n"
   },
   {
    "name": "2つの乗り物を項目ごとに比較表にする",
    "code": "# 作例データ（数値は代表的な目安）です。デモ値を変えれば使えます\na = {\"名前\": \"新幹線\", \"速度km/h\": 300, \"定員\": 1300, \"全長m\": 400}\nb = {\"名前\": \"旅客機\", \"速度km/h\": 900, \"定員\": 400, \"全長m\": 70}\nprint(f\"{'項目':10s} {a['名前']:>8s} {b['名前']:>8s}\")\nfor key in (\"速度km/h\", \"定員\", \"全長m\"):\n    diff = a[key] - b[key]\n    print(f\"{key:10s} {a[key]:8} {b[key]:8}  差{diff:+}\")\nprint(\"速さでは旅客機、定員では新幹線が上回ります\")\n"
   },
   {
    "name": "乗り物の登場年を時代順タイムラインに並べる",
    "code": "# 作例データ（年は一般に知られる目安）です。デモ値を変えれば使えます\nhistory = [(\"蒸気機関車\", 1804), (\"自転車\", 1817), (\"自動車\", 1885),\n           (\"飛行機\", 1903), (\"新幹線\", 1964), (\"ジェット旅客機\", 1952)]\nordered = sorted(history, key=lambda x: x[1])\nprev = None\nfor name, year in ordered:\n    gap = f\"（前から{year-prev}年後）\" if prev else \"\"\n    print(f\"{year}年 {name}{gap}\")\n    prev = year\n"
   },
   {
    "name": "動力源ごとに乗り物を集計する図鑑統計",
    "code": "# 作例データです。デモ値を変えれば使えます\nfrom collections import Counter, defaultdict\nvehicles = [(\"新幹線\",\"電気\"),(\"電車\",\"電気\"),(\"バス\",\"エンジン\"),(\"トラック\",\"エンジン\"),\n            (\"自転車\",\"人力\"),(\"ヨット\",\"風\"),(\"電気自動車\",\"電気\"),(\"帆船\",\"風\")]\ncount = Counter(power for _, power in vehicles)\ngroups = defaultdict(list)\nfor name, power in vehicles:\n    groups[power].append(name)\nfor power, n in count.most_common():\n    print(f\"{power}: {n}種 {groups[power]}\")\n"
   },
   {
    "name": "定員と速度の条件で乗り物を絞り込む",
    "code": "# 作例データ（数値は代表的な目安）です。デモ値を変えれば使えます\nvehicles = [(\"自転車\",1,20),(\"乗用車\",5,100),(\"バス\",70,60),\n            (\"新幹線\",1300,300),(\"旅客機\",400,900),(\"フェリー\",800,45)]\nmin_capacity, min_speed = 100, 100\nhits = [v for v in vehicles if v[1] >= min_capacity and v[2] >= min_speed]\nprint(f\"定員{min_capacity}人以上かつ時速{min_speed}km以上:\")\nfor name, cap, speed in hits:\n    print(f\"- {name}: 定員{cap}人 時速{speed}km\")\nprint(f\"{len(vehicles)}種中{len(hits)}種が条件に合います\")\n"
   }
  ]
 },
 "py37": {
  "label": "図鑑：動物（作例）",
  "items": [
   {
    "name": "生息地で動物を絞り込む動物図鑑フィルタ",
    "code": "# 作例データ（一般知識レベル）です。デモ値を変えれば使えます\nanimals = [(\"ライオン\",\"サバンナ\"),(\"ペンギン\",\"南極周辺\"),(\"コアラ\",\"ユーカリ林\"),\n           (\"シマウマ\",\"サバンナ\"),(\"ホッキョクグマ\",\"北極\"),(\"キリン\",\"サバンナ\")]\nhabitat = \"サバンナ\"\nhits = [name for name, place in animals if place == habitat]\nprint(f\"{habitat}に住む動物: {hits}\")\nplaces = sorted(set(place for _, place in animals))\nprint(\"図鑑にある生息地:\", places)\n"
   },
   {
    "name": "動物の体長を対数スケールのバーで比べる",
    "code": "# 作例データ（体長は代表的な目安）です。デモ値を変えれば使えます\nimport math\nanimals = [(\"ハムスター\", 0.1), (\"猫\", 0.5), (\"ライオン\", 2.0), (\"キリン\", 4.5), (\"シロナガスクジラ\", 27)]\nfor name, length in sorted(animals, key=lambda x: x[1]):\n    # 対数にすると小さな動物も見える\n    bar = \"#\" * max(1, round((math.log10(length) + 1) * 15))\n    print(f\"{name:10s} 約{length}m {bar}\")\nprint(\"クジラはハムスターの約270倍の長さです\")\n"
   },
   {
    "name": "食性ごとに動物をグループ化する",
    "code": "# 作例データです。デモ値を変えれば使えます\nfrom collections import defaultdict\nanimals = [(\"ライオン\",\"肉食\"),(\"キリン\",\"草食\"),(\"クマ\",\"雑食\"),\n           (\"シマウマ\",\"草食\"),(\"オオカミ\",\"肉食\"),(\"イノシシ\",\"雑食\"),(\"コアラ\",\"草食\")]\ngroups = defaultdict(list)\nfor name, diet in animals:\n    groups[diet].append(name)\nfor diet in (\"草食\", \"肉食\", \"雑食\"):\n    print(f\"{diet}（{len(groups[diet])}種）: {groups[diet]}\")\n"
   },
   {
    "name": "特徴の説明から動物を当てる図鑑クイズ",
    "code": "# 作例データです。デモ値を変えれば使えます\nimport random\nquiz = [(\"首がとても長く、高い木の葉を食べる\", \"キリン\"),\n        (\"白と黒の縞模様が特徴\", \"シマウマ\"),\n        (\"袋の中で赤ちゃんを育てる\", \"カンガルー\"),\n        (\"冬に眠ることがある大きな動物\", \"クマ\")]\nrng = random.Random(3)\nfor i, (question, answer) in enumerate(rng.sample(quiz, len(quiz)), 1):\n    print(f\"第{i}問: {question}\")\n    print(f\"  答え: {answer}\")\n"
   },
   {
    "name": "動物の分類を系統樹のように表示する",
    "code": "# 作例データです。デモ値を変えれば使えます\ntree = {\"哺乳類\": {\"ネコ科\": [\"ライオン\", \"トラ\", \"猫\"], \"イヌ科\": [\"オオカミ\", \"犬\"]},\n        \"鳥類\": {\"ペンギン科\": [\"コウテイペンギン\"], \"フクロウ科\": [\"シロフクロウ\"]},\n        \"魚類\": {\"サメ類\": [\"ジンベエザメ\"]}}\ndef show(node, depth=0):\n    if isinstance(node, dict):\n        for key, child in node.items():\n            print(\"  \" * depth + \"- \" + key)\n            show(child, depth + 1)\n    else:\n        for item in node:\n            print(\"  \" * depth + \"・\" + item)\nshow(tree)\n"
   },
   {
    "name": "動物の寿命ランキングを作る",
    "code": "# 作例データ（寿命は一般的な目安）です。デモ値を変えれば使えます\nanimals = [(\"ハムスター\", 3), (\"犬\", 13), (\"猫\", 15), (\"馬\", 28), (\"ゾウ\", 65), (\"リクガメ\", 100)]\nranked = sorted(animals, key=lambda x: -x[1])\nfor rank, (name, life) in enumerate(ranked, 1):\n    print(f\"{rank}位 {name}: 約{life}年\")\nprint(f\"最長は最短の約{ranked[0][1]//ranked[-1][1]}倍です\")\nprint(\"飼育下と野生でも寿命は変わります\")\nprint(\"大きな動物ほど長生きの傾向があります\")\n"
   },
   {
    "name": "学名の一部から動物を検索する図鑑",
    "code": "# 作例データです。デモ値を変えれば使えます\nanimals = [(\"ライオン\", \"Panthera leo\"), (\"トラ\", \"Panthera tigris\"),\n           (\"ヒョウ\", \"Panthera pardus\"), (\"オオカミ\", \"Canis lupus\"), (\"犬\", \"Canis familiaris\")]\nkeyword = \"Panthera\"\nhits = [(n, s) for n, s in animals if keyword.lower() in s.lower()]\nprint(f\"学名に「{keyword}」を含む動物 {len(hits)}種\")\nfor name, scientific in hits:\n    print(f\"- {name} ({scientific})\")\nprint(\"同じ属の仲間がまとめて見つかります\")\n"
   },
   {
    "name": "2種の動物の体重が何倍違うか比べる",
    "code": "# 作例データ（体重は代表的な目安）です。デモ値を変えれば使えます\nanimals = {\"猫\": 4, \"ライオン\": 190, \"ゾウ\": 5000, \"シロナガスクジラ\": 130000}\npairs = [(\"猫\", \"ライオン\"), (\"ライオン\", \"ゾウ\"), (\"ゾウ\", \"シロナガスクジラ\")]\nfor small, big in pairs:\n    ratio = animals[big] / animals[small]\n    print(f\"{big}（{animals[big]:,}kg）は{small}（{animals[small]}kg）の約{ratio:.0f}倍\")\nprint(\"体重は個体差が大きいので目安として見てください\")\nprint(\"クジラは地球最大級の動物とされます\")\n"
   },
   {
    "name": "昼行性と夜行性で動物を集計して絞る",
    "code": "# 作例データです。デモ値を変えれば使えます\nfrom collections import Counter\nanimals = [(\"ライオン\",\"昼行性\"),(\"フクロウ\",\"夜行性\"),(\"キリン\",\"昼行性\"),\n           (\"コウモリ\",\"夜行性\"),(\"シマウマ\",\"昼行性\"),(\"ハリネズミ\",\"夜行性\")]\ncount = Counter(kind for _, kind in animals)\nprint(\"集計:\", dict(count))\nnight = [name for name, kind in animals if kind == \"夜行性\"]\nprint(\"夜に活動する動物:\", night)\n"
   },
   {
    "name": "2つの地域に共通する動物を集合演算で探す",
    "code": "# 作例データです。デモ値を変えれば使えます\nafrica = {\"ライオン\", \"キリン\", \"シマウマ\", \"ゾウ\", \"カバ\"}\nzoo_a = {\"ライオン\", \"ペンギン\", \"キリン\", \"コアラ\"}\nprint(\"共通:\", sorted(africa & zoo_a))\nprint(\"アフリカだけ:\", sorted(africa - zoo_a))\nprint(\"どちらかにいる全種:\", len(africa | zoo_a), \"種\")\nprint(\"動物園だけにいる種:\", sorted(zoo_a - africa))\nprint(\"集合演算で図鑑の重なりがすぐ分かります\")\n"
   }
  ]
 },
 "py38": {
  "label": "無料API・スクレイピング整理",
  "items": [
   {
    "name": "Open-Meteoで天気予報を取り最高・最低を出す",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://api.open-meteo.com/v1/forecast?latitude=36.87&longitude=140.02&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"daily\":{\"time\":[\"2026-12-17\",\"2026-12-18\"],\"temperature_2m_max\":[12.3,10.1],\"temperature_2m_min\":[2.0,1.2],\"precipitation_probability_max\":[20,80]}}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nd=data[\"daily\"]\nfor i,day in enumerate(d[\"time\"]):\n    print(day,f\"最高{d['temperature_2m_max'][i]}℃ 最低{d['temperature_2m_min'][i]}℃ 降水確率{d['precipitation_probability_max'][i]}%\")\n    print(\"  傘を持っていく\" if d[\"precipitation_probability_max\"][i]>=50 else \"  傘は不要そう\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "Frankfurter為替APIで外貨を円換算する",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://api.frankfurter.app/latest?from=USD&to=JPY,EUR,GBP\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"base\":\"USD\",\"date\":\"2026-12-16\",\"rates\":{\"JPY\":155.2,\"EUR\":0.92,\"GBP\":0.79}}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\namount=100\nprint(\"基準日:\",data[\"date\"],\"1USD =\",data[\"rates\"][\"JPY\"],\"円\")\nprint(f\"{amount}USD は {amount*data['rates']['JPY']:,.0f}円\")\nfor cur,rate in data[\"rates\"].items():\n    print(f\"1USD = {rate} {cur}\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "REST Countriesで人口密度を比べる",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://restcountries.com/v3.1/region/asia?fields=name,population,area\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo=[{\"name\":{\"common\":\"Japan\"},\"population\":124000000,\"area\":377930},{\"name\":{\"common\":\"Mongolia\"},\"population\":3400000,\"area\":1564110},{\"name\":{\"common\":\"Bangladesh\"},\"population\":173000000,\"area\":147570}]\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nrows=[]\nfor c in data:\n    density=c[\"population\"]/c[\"area\"]\n    rows.append((density,c[\"name\"][\"common\"]))\n    print(c[\"name\"][\"common\"],f\"人口{c['population']:,} 面積{c['area']:,}km2 密度{density:.1f}人/km2\")\nprint(\"最も密な国:\",max(rows)[1])\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "Sunrise-Sunset APIで昼の長さを求める",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://api.sunrise-sunset.org/json?lat=36.87&lng=140.02&formatted=0\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"results\":{\"sunrise\":\"2026-12-16T21:45:00+00:00\",\"sunset\":\"2026-12-17T07:30:00+00:00\",\"day_length\":35100},\"status\":\"OK\"}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nr=data[\"results\"]\nhours=r[\"day_length\"]//3600; mins=(r[\"day_length\"]%3600)//60\nprint(\"日の出(UTC):\",r[\"sunrise\"])\nprint(\"日の入(UTC):\",r[\"sunset\"])\nprint(f\"昼の長さ: {hours}時間{mins}分\")\nprint(\"日本時間はUTC+9時間に直して読む\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "ISS位置APIで現在地からの距離を概算する",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"http://api.open-notify.org/iss-now.json\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"message\":\"success\",\"timestamp\":1765930000,\"iss_position\":{\"latitude\":\"35.0\",\"longitude\":\"140.0\"}}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nimport math\nlat=float(data[\"iss_position\"][\"latitude\"]); lon=float(data[\"iss_position\"][\"longitude\"])\ntokyo=(35.68,139.69)\ndlat=(lat-tokyo[0])*111\ndlon=(lon-tokyo[1])*91\ndist=math.hypot(dlat,dlon)\nprint(f\"ISS位置 緯度{lat} 経度{lon}\")\nprint(f\"東京からの地上距離の概算: 約{dist:.0f}km\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "P2P地震情報APIで最大震度・規模を集計する",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://api.p2pquake.net/v2/history?codes=551&limit=5\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo=[{\"earthquake\":{\"maxScale\":30,\"hypocenter\":{\"name\":\"茨城県沖\",\"magnitude\":4.2}}},{\"earthquake\":{\"maxScale\":20,\"hypocenter\":{\"name\":\"千葉県東方沖\",\"magnitude\":3.8}}},{\"earthquake\":{\"maxScale\":40,\"hypocenter\":{\"name\":\"福島県沖\",\"magnitude\":5.1}}}]\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nfor item in data:\n    eq=item[\"earthquake\"]\n    print(eq[\"hypocenter\"][\"name\"],\"M\",eq[\"hypocenter\"][\"magnitude\"],\"最大震度コード\",eq[\"maxScale\"])\nbiggest=max(data,key=lambda x:x[\"earthquake\"][\"hypocenter\"][\"magnitude\"])\nprint(\"最大規模:\",biggest[\"earthquake\"][\"hypocenter\"][\"name\"],biggest[\"earthquake\"][\"hypocenter\"][\"magnitude\"])\nprint(\"震度コードは10=震度1、30=震度3、40=震度4のように読む\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "辞書APIで英単語の品詞と意味を数える",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://api.dictionaryapi.dev/api/v2/entries/en/hello\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo=[{\"word\":\"hello\",\"meanings\":[{\"partOfSpeech\":\"exclamation\",\"definitions\":[{\"definition\":\"Used as a greeting.\"}]},{\"partOfSpeech\":\"noun\",\"definitions\":[{\"definition\":\"An utterance of hello.\"},{\"definition\":\"A greeting.\"}]}]}]\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nentry=data[0]\nprint(\"単語:\",entry[\"word\"])\nfor m in entry[\"meanings\"]:\n    print(m[\"partOfSpeech\"],f\"意味{len(m['definitions'])}件\")\n    for d in m[\"definitions\"]:\n        print(\"  -\",d[\"definition\"])\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "GitHub公開APIでリポジトリ情報を読む",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://api.github.com/repos/python/cpython\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"full_name\":\"python/cpython\",\"stargazers_count\":65000,\"forks_count\":30000,\"language\":\"Python\",\"open_issues_count\":7000}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nprint(\"リポジトリ:\",data[\"full_name\"],\"言語:\",data[\"language\"])\nprint(f\"スター{data['stargazers_count']:,} フォーク{data['forks_count']:,}\")\nprint(f\"フォーク/スター比 {data['forks_count']/data['stargazers_count']:.2f}\")\nprint(\"未解決Issue:\",data[\"open_issues_count\"])\nprint(\"認証なしは回数制限が厳しいので多用しない\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "世界銀行APIでGDPの伸びを計算する",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://api.worldbank.org/v2/country/JPN/indicator/NY.GDP.MKTP.CD?format=json&per_page=5\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo=[{\"page\":1},[{\"date\":\"2024\",\"value\":4.02e12},{\"date\":\"2023\",\"value\":4.21e12},{\"date\":\"2022\",\"value\":4.26e12}]]\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nrows=data[1]\nfor r in rows:\n    print(r[\"date\"],f\"{r['value']/1e12:.2f}兆ドル\")\nnew,old=rows[0][\"value\"],rows[1][\"value\"]\nprint(f\"前年比 {(new/old-1)*100:+.1f}%（ドル建て）\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "郵便番号APIで住所を組み立てる",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://zipcloud.ibsnet.co.jp/api/search?zipcode=1000001\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"status\":200,\"results\":[{\"address1\":\"東京都\",\"address2\":\"千代田区\",\"address3\":\"千代田\",\"kana1\":\"トウキョウト\",\"kana2\":\"チヨダク\",\"kana3\":\"チヨダ\"}]}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nr=data[\"results\"][0]\nprint(\"住所:\",\"\".join([r[\"address1\"],r[\"address2\"],r[\"address3\"]]))\nprint(\"読み:\",\"\".join([r[\"kana1\"],r[\"kana2\"],r[\"kana3\"]]))\nprint(\"フォームの住所自動入力に使える形\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "Open-Meteoジオコーディングで地名から座標を探す",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://geocoding-api.open-meteo.com/v1/search?name=Utsunomiya&count=3&language=ja\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"results\":[{\"name\":\"宇都宮市\",\"latitude\":36.56,\"longitude\":139.88,\"population\":518000},{\"name\":\"宇都宮\",\"latitude\":36.55,\"longitude\":139.87,\"population\":0}]}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nfor r in data.get(\"results\",[]):\n    print(r[\"name\"],f\"緯度{r['latitude']} 経度{r['longitude']} 人口{r.get('population',0):,}\")\nbest=max(data[\"results\"],key=lambda r:r.get(\"population\",0))\nprint(\"人口最大の候補を採用:\",best[\"name\"])\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "CoinGeckoで暗号資産価格の変動率を見る",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum&vs_currencies=jpy&include_24hr_change=true\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"bitcoin\":{\"jpy\":15000000,\"jpy_24h_change\":2.4},\"ethereum\":{\"jpy\":520000,\"jpy_24h_change\":-1.1}}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nfor coin,v in data.items():\n    print(coin,f\"{v['jpy']:,}円 24時間変動{v['jpy_24h_change']:+.1f}%\")\nprint(\"価格は参考表示用。投資判断の根拠にしない\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "USGS地震APIで震源の深さと規模を絞る",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&limit=5&minmagnitude=5\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"features\":[{\"properties\":{\"mag\":5.6,\"place\":\"Offshore Chile\"},\"geometry\":{\"coordinates\":[-72.0,-38.0,25.0]}},{\"properties\":{\"mag\":6.1,\"place\":\"Near Coast of Peru\"},\"geometry\":{\"coordinates\":[-76.0,-14.0,80.0]}}]}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nfor f in data[\"features\"]:\n    lon,lat,depth=f[\"geometry\"][\"coordinates\"]\n    print(f\"M{f['properties']['mag']} {f['properties']['place']} 深さ{depth}km\")\ndeep=[f for f in data[\"features\"] if f[\"geometry\"][\"coordinates\"][2]>=70]\nprint(\"深さ70km以上の深発地震:\",len(deep),\"件\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "Open Libraryで本の出版年を集計する",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://openlibrary.org/search.json?q=python&limit=5&fields=title,first_publish_year,author_name\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"docs\":[{\"title\":\"Learning Python\",\"first_publish_year\":1999},{\"title\":\"Python Crash Course\",\"first_publish_year\":2015},{\"title\":\"Fluent Python\",\"first_publish_year\":2015}]}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nfrom collections import Counter\nyears=[d[\"first_publish_year\"] for d in data[\"docs\"]]\nfor d in data[\"docs\"]:\n    print(d[\"first_publish_year\"],d[\"title\"])\nprint(\"年代別:\",Counter(y//10*10 for y in years))\nprint(\"最も古い本:\",min(years),\"年\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "Wikipedia要約APIで記事の概要を読む",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://ja.wikipedia.org/api/rest_v1/page/summary/%E5%AE%87%E9%83%BD%E5%AE%AE%E5%B8%82\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"title\":\"宇都宮市\",\"extract\":\"宇都宮市は、栃木県の中部に位置する市で、県庁所在地である。餃子の街としても知られる。\"}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nprint(\"タイトル:\",data[\"title\"])\nprint(data[\"extract\"])\nprint(\"要約の文字数:\",len(data[\"extract\"]))\nprint(\"本文はCC BY-SA。引用時は出典表記が必要\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "Hacker News APIで人気記事のスコア順に並べる",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://hacker-news.firebaseio.com/v0/topstories.json\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo=[101,102,103]\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\n# 実通信時はID一覧の後に /v0/item/{id}.json を個別取得する\ndemo_items=[{\"id\":101,\"title\":\"New Python release\",\"score\":320},{\"id\":102,\"title\":\"Show HN: My tool\",\"score\":150},{\"id\":103,\"title\":\"Ask HN: Tips?\",\"score\":90}]\nfor item in sorted(demo_items,key=lambda x:-x[\"score\"]):\n    print(item[\"score\"],item[\"title\"])\nprint(\"ID取得→詳細取得の2段階がこのAPIの形\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "JSONPlaceholderで投稿をユーザー別に集計する",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://jsonplaceholder.typicode.com/posts\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo=[{\"userId\":1,\"title\":\"hello world post\"},{\"userId\":1,\"title\":\"second post here\"},{\"userId\":2,\"title\":\"another user post\"}]\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nfrom collections import Counter\ncounts=Counter(p[\"userId\"] for p in data)\nprint(\"ユーザー別投稿数:\",dict(counts))\nfor p in data:\n    print(f\"user{p['userId']}: {p['title']}（{len(p['title'].split())}語）\")\nprint(\"開発練習用のダミーAPI。本番データではない\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "Open Food Factsで栄養成分を比べる",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://world.openfoodfacts.org/api/v2/product/3017620422003.json\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"product\":{\"product_name\":\"Hazelnut Spread\",\"nutriments\":{\"energy-kcal_100g\":539,\"sugars_100g\":56.3,\"fat_100g\":30.9,\"proteins_100g\":6.3}}}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\np=data[\"product\"]; n=p[\"nutriments\"]\nprint(p[\"product_name\"],\"（100gあたり）\")\nprint(f\"熱量{n['energy-kcal_100g']}kcal 糖類{n['sugars_100g']}g 脂肪{n['fat_100g']}g たんぱく質{n['proteins_100g']}g\")\nspoon=15\nprint(f\"大さじ1杯({spoon}g)なら熱量{round(n['energy-kcal_100g']*spoon/100)}kcal\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "GBIFで生物の観察記録を年別に数える",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://api.gbif.org/v1/occurrence/search?scientificName=Panthera%20tigris&limit=5\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"count\":12345,\"results\":[{\"year\":2024,\"country\":\"India\"},{\"year\":2024,\"country\":\"Nepal\"},{\"year\":2023,\"country\":\"India\"}]}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nfrom collections import Counter\nprint(\"総記録数:\",data[\"count\"])\nprint(\"年別:\",dict(Counter(r[\"year\"] for r in data[\"results\"])))\nprint(\"国別:\",dict(Counter(r[\"country\"] for r in data[\"results\"])))\nprint(\"全件取るのではなくlimitで絞るのが礼儀\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "OpenAlexで論文の被引用数を比べる",
    "code": "import json,urllib.request\nUSE_NETWORK=False  # Trueにすると実際に通信します（キー不要）\nURL=\"https://api.openalex.org/works?search=machine%20learning&per-page=3\"\ndef fetch():\n    req=urllib.request.Request(URL,headers={\"User-Agent\":\"GengoShokunin-Sample/1.0\"})\n    with urllib.request.urlopen(req,timeout=10) as res:\n        return json.loads(res.read().decode(\"utf-8\"))\ndemo={\"results\":[{\"title\":\"Deep Learning\",\"cited_by_count\":120000,\"publication_year\":2015},{\"title\":\"Attention Is All You Need\",\"cited_by_count\":90000,\"publication_year\":2017}]}\ntry:\n    data=fetch() if USE_NETWORK else demo\nexcept Exception as e:\n    print(\"取得失敗（通信・タイムアウト等）:\",e); data=demo\n\nfor w in sorted(data[\"results\"],key=lambda x:-x[\"cited_by_count\"]):\n    age=2026-w[\"publication_year\"]\n    print(w[\"publication_year\"],w[\"title\"],f\"被引用{w['cited_by_count']:,}\")\n    print(f\"  年あたり約{w['cited_by_count']//max(age,1):,}回\")\n\nprint(\"※既定はデモデータで完走。Trueで通信、失敗時はデモ表示\")"
   },
   {
    "name": "スクレイピング整理：タイトルとメタ説明を抜く",
    "code": "# 注意: 対象サイトの利用規約とrobots.txtを必ず確認すること\n# 注意: アクセス間隔を空け、大量アクセスは禁止。既定では実サイトへ接続しません\nTARGET_URL=\"\"  # ユーザーが許可されたURLを入れる変数（空ならデモのみ）\nhtml=\"<html><head><title>サンプル店</title><meta name='description' content='地元の名店です'></head><body>本文</body></html>\"\n\nimport re\ntitle=re.search(r\"<title>(.*?)</title>\",html).group(1)\ndesc=re.search(r\"name='description' content='(.*?)'\",html).group(1)\nprint(\"タイトル:\",title)\nprint(\"説明:\",desc)\nprint(\"検索結果の見え方チェックに使える\")\n\nprint(\"※サンプルHTMLの解析デモです。実サイト取得は規約確認の上で\")"
   },
   {
    "name": "スクレイピング整理：リンク一覧を抽出して分類する",
    "code": "# 注意: 対象サイトの利用規約とrobots.txtを必ず確認すること\n# 注意: アクセス間隔を空け、大量アクセスは禁止。既定では実サイトへ接続しません\nTARGET_URL=\"\"  # ユーザーが許可されたURLを入れる変数（空ならデモのみ）\nhtml=\"<a href='/menu'>メニュー</a><a href='https://example.com/sns'>SNS</a><a href='/access'>アクセス</a>\"\n\nimport re\nlinks=re.findall(r\"href='([^']+)'>([^<]+)</a>\",html)\nfor url,text in links:\n    kind=\"外部\" if url.startswith(\"http\") else \"内部\"\n    print(kind,text,url)\nprint(\"内部リンク\",sum(1 for u,_ in links if not u.startswith(\"http\")),\"件\")\n\nprint(\"※サンプルHTMLの解析デモです。実サイト取得は規約確認の上で\")"
   },
   {
    "name": "スクレイピング整理：表を辞書のリストに変換する",
    "code": "# 注意: 対象サイトの利用規約とrobots.txtを必ず確認すること\n# 注意: アクセス間隔を空け、大量アクセスは禁止。既定では実サイトへ接続しません\nTARGET_URL=\"\"  # ユーザーが許可されたURLを入れる変数（空ならデモのみ）\nhtml='<table><tr><th>商品</th><th>価格</th></tr><tr><td>りんご</td><td>150</td></tr><tr><td>みかん</td><td>120</td></tr></table>'\n\nimport re\nrows=re.findall(r\"<tr>(.*?)</tr>\",html)\nheader=re.findall(r\"<t[hd]>(.*?)</t[hd]>\",rows[0])\nrecords=[]\nfor row in rows[1:]:\n    cells=re.findall(r\"<td>(.*?)</td>\",row)\n    records.append(dict(zip(header,cells)))\nfor r in records: print(r)\nprint(\"平均価格:\",sum(int(r[\"価格\"]) for r in records)/len(records))\n\nprint(\"※サンプルHTMLの解析デモです。実サイト取得は規約確認の上で\")"
   },
   {
    "name": "スクレイピング整理：見出しから目次を作る",
    "code": "# 注意: 対象サイトの利用規約とrobots.txtを必ず確認すること\n# 注意: アクセス間隔を空け、大量アクセスは禁止。既定では実サイトへ接続しません\nTARGET_URL=\"\"  # ユーザーが許可されたURLを入れる変数（空ならデモのみ）\nhtml='<h1>旅行記</h1><h2>1日目</h2><p>本文</p><h2>2日目</h2><h3>温泉</h3>'\n\nimport re\nfor level,text in re.findall(r\"<h([1-3])>(.*?)</h\\1>\",html):\n    print(\"  \"*(int(level)-1)+f\"H{level} {text}\")\nprint(\"記事の構成チェックや目次生成に使える\")\n\nprint(\"※サンプルHTMLの解析デモです。実サイト取得は規約確認の上で\")"
   },
   {
    "name": "スクレイピング整理：画像のalt属性を点検する",
    "code": "# 注意: 対象サイトの利用規約とrobots.txtを必ず確認すること\n# 注意: アクセス間隔を空け、大量アクセスは禁止。既定では実サイトへ接続しません\nTARGET_URL=\"\"  # ユーザーが許可されたURLを入れる変数（空ならデモのみ）\nhtml=\"<img src='a.jpg' alt='店の外観'><img src='b.jpg'><img src='c.jpg' alt=''>\"\n\nimport re\nimgs=re.findall(r\"<img src='([^']+)'(?: alt='([^']*)')?>\",html)\nfor src,alt in imgs:\n    print(src,\"alt:\",alt if alt else \"（なし／空）\")\nmissing=sum(1 for _,alt in imgs if not alt)\nprint(f\"alt未設定 {missing}/{len(imgs)} 件（アクセシビリティ点検）\")\n\nprint(\"※サンプルHTMLの解析デモです。実サイト取得は規約確認の上で\")"
   },
   {
    "name": "スクレイピング整理：価格表記を正規表現で拾う",
    "code": "# 注意: 対象サイトの利用規約とrobots.txtを必ず確認すること\n# 注意: アクセス間隔を空け、大量アクセスは禁止。既定では実サイトへ接続しません\nTARGET_URL=\"\"  # ユーザーが許可されたURLを入れる変数（空ならデモのみ）\nhtml='<p>特価 1,280円（税込）通常価格 1,500円 送料 550円</p>'\n\nimport re\nprices=[int(p.replace(\",\",\"\")) for p in re.findall(r\"([0-9,]+)円\",html)]\nprint(\"拾った金額:\",prices)\nprint(\"最安:\",min(prices),\"合計:\",sum(prices))\nprint(\"カンマ付き数字の処理がポイント\")\n\nprint(\"※サンプルHTMLの解析デモです。実サイト取得は規約確認の上で\")"
   },
   {
    "name": "スクレイピング整理：日付表記を拾って並べ替える",
    "code": "# 注意: 対象サイトの利用規約とrobots.txtを必ず確認すること\n# 注意: アクセス間隔を空け、大量アクセスは禁止。既定では実サイトへ接続しません\nTARGET_URL=\"\"  # ユーザーが許可されたURLを入れる変数（空ならデモのみ）\nhtml='<li>2026年12月20日 イベント</li><li>2026/12/18 締切</li><li>2026-12-25 開始</li>'\n\nimport re\nfrom datetime import date\ndates=[]\nfor y,m,d in re.findall(r\"(\\d{4})[年/-](\\d{1,2})[月/-](\\d{1,2})\",html):\n    dates.append(date(int(y),int(m),int(d)))\nfor d in sorted(dates): print(d)\nprint(\"表記ゆれをdate型にそろえると並べ替えできる\")\n\nprint(\"※サンプルHTMLの解析デモです。実サイト取得は規約確認の上で\")"
   },
   {
    "name": "スクレイピング整理：次ページリンクを探す",
    "code": "# 注意: 対象サイトの利用規約とrobots.txtを必ず確認すること\n# 注意: アクセス間隔を空け、大量アクセスは禁止。既定では実サイトへ接続しません\nTARGET_URL=\"\"  # ユーザーが許可されたURLを入れる変数（空ならデモのみ）\nhtml=\"<a href='/list?page=1'>1</a><a href='/list?page=2'>2</a><a rel='next' href='/list?page=3'>次へ</a>\"\n\nimport re\nm=re.search(r\"rel='next' href='([^']+)'\",html)\nprint(\"次ページ:\",m.group(1) if m else \"なし（最終ページ）\")\npages=re.findall(r\"page=(\\d+)\",html)\nprint(\"見つかったページ番号:\",pages)\nprint(\"実際に辿る場合は1秒以上間隔を空けること\")\n\nprint(\"※サンプルHTMLの解析デモです。実サイト取得は規約確認の上で\")"
   },
   {
    "name": "スクレイピング整理：フォーム項目を棚卸しする",
    "code": "# 注意: 対象サイトの利用規約とrobots.txtを必ず確認すること\n# 注意: アクセス間隔を空け、大量アクセスは禁止。既定では実サイトへ接続しません\nTARGET_URL=\"\"  # ユーザーが許可されたURLを入れる変数（空ならデモのみ）\nhtml=\"<form><input name='name' type='text'><input name='email' type='email'><select name='plan'><option>月額</option></select><button>送信</button></form>\"\n\nimport re\nfor name,typ in re.findall(r\"<input name='([^']+)' type='([^']+)'\",html):\n    print(f\"入力 {name}（{typ}）\")\nfor name in re.findall(r\"<select name='([^']+)'\",html):\n    print(f\"選択 {name}\")\nprint(\"自動送信はせず、項目の確認だけに使う\")\n\nprint(\"※サンプルHTMLの解析デモです。実サイト取得は規約確認の上で\")"
   },
   {
    "name": "スクレイピング整理：JSON-LD構造化データを読む",
    "code": "# 注意: 対象サイトの利用規約とrobots.txtを必ず確認すること\n# 注意: アクセス間隔を空け、大量アクセスは禁止。既定では実サイトへ接続しません\nTARGET_URL=\"\"  # ユーザーが許可されたURLを入れる変数（空ならデモのみ）\nhtml='<script type=\"application/ld+json\">{\"@type\":\"Restaurant\",\"name\":\"サンプル食堂\",\"servesCuisine\":\"和食\",\"priceRange\":\"¥¥\"}</script>'\n\nimport re,json\nm=re.search(r\"application/ld.json..(.*?)</script>\",html)\ndata=json.loads(m.group(1))\nfor k,v in data.items(): print(k,\":\",v)\nprint(\"構造化データがあると解析が安定する\")\n\nprint(\"※サンプルHTMLの解析デモです。実サイト取得は規約確認の上で\")"
   }
  ]
 },
 "py39": {
  "label": "図鑑データ処理",
  "items": [
   {
    "name": "動物図鑑：あいまい検索（編集距離）",
    "code": "animals=[\"ライオン\",\"トラ\",\"ヒョウ\",\"チーター\",\"ゾウ\",\"キリン\",\"シマウマ\",\"カバ\"]\ndef distance(a,b):\n    dp=list(range(len(b)+1))\n    for i,ca in enumerate(a,1):\n        prev,dp[0]=dp[0],i\n        for j,cb in enumerate(b,1):\n            cur=dp[j]\n            dp[j]=min(dp[j]+1,dp[j-1]+1,prev+(ca!=cb))\n            prev=cur\n    return dp[-1]\nquery=\"ライオ\"\nranked=sorted(animals,key=lambda name:distance(query,name))\nfor name in ranked[:3]:\n    print(name,\"距離\",distance(query,name))\nprint(\"打ち間違いに強い検索の仕組み。データは作例\")"
   },
   {
    "name": "乗り物図鑑：条件フィルタで絞り込む",
    "code": "# 乗り物図鑑：条件フィルタで絞り込む\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nvehicles=[(\"新幹線\",300,\"鉄道\"),(\"特急\",130,\"鉄道\"),(\"飛行機\",900,\"空\"),(\"フェリー\",40,\"海\"),(\"バス\",100,\"道路\"),(\"自転車\",25,\"道路\")]\nprint(\"時速100km以上かつ鉄道以外:\")\nfor name,speed,kind in vehicles:\n    if speed>=100 and kind!=\"鉄道\":\n        print(f\" {name} {speed}km/h {kind}\")\nprint(\"全件:\")\nfor name,speed,kind in vehicles:\n    print(f\" {name} {speed}km/h {kind}\")\nprint(\"速度は代表値の作例\")"
   },
   {
    "name": "動物図鑑：似た動物を推薦する（特徴ベクトル）",
    "code": "import math\nanimals={\"ライオン\":[5,4,1],\"トラ\":[5,5,1],\"チーター\":[3,5,5],\"ゾウ\":[1,5,1],\"ウサギ\":[0,1,4]}\ntarget=\"ライオン\"\ndef cosine(a,b):\n    dot=sum(x*y for x,y in zip(a,b))\n    return dot/(math.sqrt(sum(x*x for x in a))*math.sqrt(sum(y*y for y in b)))\nfor name,vec in animals.items():\n    if name!=target:\n        print(name,f\"類似度{cosine(animals[target],vec):.2f}\")\nprint(\"特徴は（肉食度・大きさ・速さ）の作例スコア\")"
   },
   {
    "name": "動物図鑑：分類ツリーを表示する",
    "code": "tree={\"哺乳類\":{\"食肉目\":[\"ライオン\",\"トラ\",\"オオカミ\"],\"偶蹄目\":[\"シカ\",\"ウシ\"]},\n      \"鳥類\":{\"猛禽類\":[\"ワシ\",\"タカ\"],\"水鳥\":[\"カモ\",\"ハクチョウ\"]}}\ndef show(node,depth=0):\n    if isinstance(node,dict):\n        for key,child in node.items():\n            print(\"  \"*depth+\"- \"+key)\n            show(child,depth+1)\n    else:\n        for name in node:\n            print(\"  \"*depth+\"・\"+name)\nshow(tree)\nprint(\"入れ子辞書がそのまま分類の木になる\")"
   },
   {
    "name": "乗り物図鑑：比較表を自動生成する",
    "code": "# 乗り物図鑑：比較表を自動生成する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nvehicles=[(\"新幹線\",300,1300),(\"飛行機\",900,300),(\"フェリー\",40,1000),(\"高速バス\",100,50)]\nprint(f\"{'乗り物':8s}{'速度km/h':>10s}{'定員':>8s}{'東京-大阪目安':>14s}\")\nfor name,speed,capacity in vehicles:\n    hours=500/speed\n    print(f\"{name:8s}{speed:10d}{capacity:8d}{hours:13.1f}h\")\nprint(\"距離500kmで割った単純計算（乗り換え等は含まない作例）\")"
   },
   {
    "name": "動物図鑑：最大・最小と異常値を探す",
    "code": "# 動物図鑑：最大・最小と異常値を探す\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nanimals=[(\"ゾウ\",6000),(\"キリン\",1200),(\"ライオン\",190),(\"ウサギ\",2),(\"ハツカネズミ\",0.02),(\"シロナガスクジラ\",150000)]\nweights=sorted(w for _,w in animals)\nmedian=(weights[2]+weights[3])/2\nfor name,w in animals:\n    mark=\" ← 中央値の100倍超\" if w>median*100 else \"\"\n    print(name,f\"{w}kg{mark}\")\nprint(\"最重:\",max(animals,key=lambda x:x[1])[0])\nprint(\"最軽:\",min(animals,key=lambda x:x[1])[0],\"中央値\",median,\"kg\")"
   },
   {
    "name": "乗り物図鑑：種類別の分布を集計する",
    "code": "# 乗り物図鑑：種類別の分布を集計する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nfrom collections import Counter\nvehicles=[(\"新幹線\",\"鉄道\"),(\"特急\",\"鉄道\"),(\"地下鉄\",\"鉄道\"),(\"飛行機\",\"空\"),\n          (\"ヘリコプター\",\"空\"),(\"フェリー\",\"海\"),(\"貨物船\",\"海\"),(\"バス\",\"道路\"),(\"トラック\",\"道路\")]\ncounts=Counter(kind for _,kind in vehicles)\nfor kind,c in counts.most_common():\n    print(kind,c,\"件\",\"#\"*c,f\"({c/len(vehicles)*100:.0f}%)\")\nprint(\"合計\",len(vehicles),\"件\")"
   },
   {
    "name": "動物図鑑：生息地ごとにグループ化する",
    "code": "# 動物図鑑：生息地ごとにグループ化する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nfrom collections import defaultdict\nanimals=[(\"ライオン\",\"サバンナ\"),(\"シマウマ\",\"サバンナ\"),(\"ペンギン\",\"南極\"),\n         (\"シロクマ\",\"北極\"),(\"サル\",\"森林\"),(\"フクロウ\",\"森林\")]\ngroups=defaultdict(list)\nfor name,habitat in animals:\n    groups[habitat].append(name)\nfor habitat,names in groups.items():\n    print(habitat,\":\",\"、\".join(names))\nprint(\"defaultdictでキーが無くても追加できる\")"
   },
   {
    "name": "乗り物図鑑：速度順ランキングと換算",
    "code": "# 乗り物図鑑：速度順ランキングと換算\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\n# 作例データです\nvehicles=[(\"リニア\",500),(\"新幹線\",300),(\"飛行機\",900),(\"F1カー\",350),(\"自転車\",25)]\nranked=sorted(vehicles,key=lambda x:-x[1])\nfor i,(name,speed) in enumerate(ranked,1):\n    print(f\"{i}位 {name} {speed}km/h = 秒速{speed/3.6:.1f}m\")\nprint(\"km/hを3.6で割るとm/sになる\")"
   },
   {
    "name": "動物図鑑：寿命と体重の相関を散布図で見る",
    "code": "# 動物図鑑：寿命と体重の相関を散布図で見る\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\n# 作例データです\nanimals=[(\"ネズミ\",0.02,2),(\"ウサギ\",2,8),(\"イヌ\",20,13),(\"ライオン\",190,15),(\"ゾウ\",6000,65)]\nfor name,weight,life in animals:\n    print(f\"{name:6s} 体重{weight}kg 寿命{life}年 \"+\"*\"*life)\nprint(\"大きい動物ほど長生きの傾向が見える（作例データ）\")\nprint(\"体重の桁が違い過ぎる場合は対数軸が有効\")"
   }
  ]
 },
 "py40": {
  "label": "地域医療図鑑（架空）",
  "items": [
   {
    "name": "地域医療図鑑：診療科で検索する",
    "code": "# 地域医療図鑑：診療科で検索する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nhospitals=[(\"さくら総合病院\",[\"内科\",\"小児科\",\"外科\"]),(\"みどりクリニック\",[\"内科\",\"皮膚科\"]),\n           (\"あおぞら医院\",[\"小児科\",\"耳鼻科\"]),(\"ひまわり病院\",[\"外科\",\"整形外科\"])]\ntarget=\"小児科\"\nprint(target,\"のある施設:\")\nfor name,depts in hospitals:\n    if target in depts:\n        print(\" \",name,\"／\".join(depts))\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：現在地から距離順に並べる",
    "code": "import math\nhospitals=[(\"さくら総合病院\",36.56,139.88),(\"みどりクリニック\",36.58,139.90),(\"あおぞら医院\",36.52,139.85)]\nhere=(36.57,139.89)\nrows=[]\nfor name,lat,lon in hospitals:\n    dist=math.hypot((lat-here[0])*111,(lon-here[1])*91)\n    rows.append((dist,name))\nfor dist,name in sorted(rows):\n    print(f\"{name}: 約{dist:.1f}km\")\nprint(\"直線距離の概算。実際の道のりとは異なります\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：診療時間内かどうか判定する",
    "code": "# 地域医療図鑑：診療時間内かどうか判定する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nhospitals=[(\"さくら総合病院\",9,18),(\"みどりクリニック\",9,13),(\"夜間診療所（架空）\",18,23)]\nnow=14\nprint(f\"現在{now}時\")\nfor name,open_h,close_h in hospitals:\n    status=\"診療時間内\" if open_h<=now<close_h else \"時間外\"\n    print(f\"{name}: {open_h}時〜{close_h}時 {status}\")\nprint(\"受付終了時刻は別にあることが多いので要確認\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：対応言語で絞り込む",
    "code": "# 地域医療図鑑：対応言語で絞り込む\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nhospitals=[(\"さくら総合病院\",[\"日本語\",\"英語\"]),(\"みどりクリニック\",[\"日本語\"]),\n           (\"国際クリニック（架空）\",[\"日本語\",\"英語\",\"中国語\"])]\ntarget=\"英語\"\nfor name,langs in hospitals:\n    if target in langs:\n        print(name,\"対応:\",\"・\".join(langs))\nprint(\"通訳の有無や曜日は施設へ確認が必要です\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：バリアフリー条件で探す",
    "code": "# 地域医療図鑑：バリアフリー条件で探す\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nhospitals=[(\"さくら総合病院\",{\"車椅子\":True,\"エレベーター\":True,\"駐車場\":True}),\n           (\"みどりクリニック\",{\"車椅子\":True,\"エレベーター\":False,\"駐車場\":True}),\n           (\"あおぞら医院\",{\"車椅子\":False,\"エレベーター\":False,\"駐車場\":False})]\nneeds=[\"車椅子\",\"駐車場\"]\nfor name,features in hospitals:\n    ok=all(features.get(n) for n in needs)\n    print(name,\"条件を満たす\" if ok else \"条件を満たさない\",features)\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：予約枠の空きを表示するデモ",
    "code": "# 地域医療図鑑：予約枠の空きを表示するデモ\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nslots={\"9:00\":2,\"9:30\":0,\"10:00\":1,\"10:30\":3,\"11:00\":0}\nfor time,remain in slots.items():\n    mark=\"○\" if remain>=2 else \"△\" if remain==1 else \"×\"\n    print(f\"{time} {mark} 残り{remain}枠\")\navailable=[t for t,r in slots.items() if r>0]\nprint(\"予約可能な時間帯:\",available)\nprint(\"実際の予約は各施設の案内に従ってください\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：紹介の流れを状態で追う",
    "code": "# 地域医療図鑑：紹介の流れを状態で追う\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nsteps=[\"かかりつけ受診\",\"紹介状作成\",\"専門病院へ予約\",\"受診\",\"結果をかかりつけへ共有\"]\nstate=0\nfor i,step in enumerate(steps):\n    mark=\"→ 現在\" if i==state+1 else \"済\" if i<=state else \"\"\n    print(f\"{i+1}. {step} {mark}\")\nprint(\"紹介状があると初診時の追加負担が抑えられる場合があります\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：休診日カレンダーを作る",
    "code": "import calendar\nclosed_weekdays={3,6}  # 木曜・日曜休診（架空）\nyear,month=2026,12\nprint(calendar.month(year,month))\nfor day in range(1,32):\n    try:\n        wd=calendar.weekday(year,month,day)\n    except ValueError:\n        break\n    if wd in closed_weekdays:\n        print(f\"{month}/{day} 休診\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：施設設備を比較表にする",
    "code": "# 地域医療図鑑：施設設備を比較表にする\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nhospitals=[(\"さくら総合病院\",True,True,True),(\"みどりクリニック\",False,True,False),(\"ひまわり病院\",True,False,True)]\nprint(f\"{'施設':16s}{'CT':>6s}{'MRI':>6s}{'入院':>6s}\")\nfor name,ct,mri,inpatient in hospitals:\n    mark=lambda b:\"○\" if b else \"-\"\n    print(f\"{name:16s}{mark(ct):>6s}{mark(mri):>6s}{mark(inpatient):>6s}\")\nprint(\"設備の有無は優劣ではなく役割の違いとして読む\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：待ち時間の目安を推定する",
    "code": "# 地域医療図鑑：待ち時間の目安を推定する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nwaiting=8        # 待っている人数（作例）\nper_person=6     # 1人あたり分（作例）\ndoctors=2\nestimate=waiting*per_person/doctors\nprint(f\"待ち人数{waiting}人 医師{doctors}名 1人{per_person}分\")\nprint(f\"待ち時間の目安: 約{estimate:.0f}分\")\nprint(\"急患等で大きく変わるため目安に過ぎません\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：支払い方法で絞り込む",
    "code": "# 地域医療図鑑：支払い方法で絞り込む\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nhospitals=[(\"さくら総合病院\",[\"現金\",\"カード\",\"電子マネー\"]),(\"みどりクリニック\",[\"現金\"]),\n           (\"あおぞら医院\",[\"現金\",\"カード\"])]\ntarget=\"カード\"\nfor name,methods in hospitals:\n    print(name,\"・\".join(methods),\"← 対応\" if target in methods else \"\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：複数条件のAND・OR検索",
    "code": "hospitals=[(\"さくら総合病院\",\"内科\",True),(\"みどりクリニック\",\"内科\",False),\n           (\"あおぞら医院\",\"小児科\",True),(\"ひまわり病院\",\"外科\",True)]\nprint(\"内科 かつ 駐車場あり:\")\nfor name,dept,parking in hospitals:\n    if dept==\"内科\" and parking: print(\" \",name)\nprint(\"小児科 または 外科:\")\nfor name,dept,parking in hospitals:\n    if dept in (\"小児科\",\"外科\"): print(\" \",name)\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：アクセス方法をまとめて表示する",
    "code": "# 地域医療図鑑：アクセス方法をまとめて表示する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nhospitals=[(\"さくら総合病院\",\"駅から徒歩5分\",120),(\"みどりクリニック\",\"バス10分\",15),(\"あおぞら医院\",\"駅から徒歩15分\",0)]\nfor name,access,parking in hospitals:\n    print(f\"{name}: {access} 駐車場{parking}台\")\nwalk=[h for h in hospitals if \"徒歩\" in h[1]]\nprint(\"徒歩で行ける施設:\",[h[0] for h in walk])\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：お気に入り一覧を印刷用に整形する",
    "code": "favorites=[(\"さくら総合病院\",\"内科\",\"000-0000-0001\"),(\"あおぞら医院\",\"小児科\",\"000-0000-0002\")]\nprint(\"=\"*36)\nprint(\" わが家の医療機関メモ（架空）\")\nprint(\"=\"*36)\nfor name,dept,tel in favorites:\n    print(f\" {name}（{dept}）\")\n    print(f\"   電話: {tel}\")\nprint(\"冷蔵庫に貼る想定の整形例。番号は架空です\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   },
   {
    "name": "地域医療図鑑：診療科の分布を集計する",
    "code": "# 地域医療図鑑：診療科の分布を集計する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nfrom collections import Counter\nhospitals=[[\"内科\",\"小児科\"],[\"内科\",\"皮膚科\"],[\"小児科\"],[\"外科\",\"内科\"],[\"整形外科\"]]\ncounts=Counter()\nfor depts in hospitals: counts.update(depts)\nfor dept,c in counts.most_common():\n    print(dept,c,\"施設\",\"#\"*c)\nprint(\"地域にどの診療科が多いかを見る集計例\")\n\nprint('※架空の作例データです。実在の病院・医師ではありません')"
   }
  ]
 },
 "py41": {
  "label": "言葉と文章：名前と占い",
  "items": [
   {
    "name": "音節を組み合わせて名前候補を生成する（娯楽）",
    "code": "# 音節を組み合わせて名前候補を生成する（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nrandom.seed(6)\nfirst=[\"さ\",\"ゆ\",\"は\",\"あ\",\"み\",\"そ\"]; second=[\"くら\",\"き\",\"な\",\"お\",\"ずき\",\"ら\"]\nnames=set()\nwhile len(names)<6: names.add(random.choice(first)+random.choice(second))\nprint(\"名前候補:\",sorted(names))\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "姓名の画数風スコアを計算する（娯楽）",
    "code": "# 姓名の画数風スコアを計算する（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 実際の画数ではなく、文字コードから作る参考例の数値です\nname=\"さくら はな\"\nscore=sum(ord(c)%17+1 for c in name if c!=\" \")\nprint(name,\"画数風スコア:\",score)\nprint(\"一桁にすると:\",score%9 or 9)\nmessages=[\"穏やかな流れかもしれません\",\"新しい出会いの参考例です\",\"休息を意識するとよいかもしれません\"]\nprint(messages[score%len(messages)])\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "生年月日の数字を足して数秘術風に読む（娯楽）",
    "code": "# 生年月日の数字を足して数秘術風に読む（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nbirth=\"20261216\"\nn=sum(int(c) for c in birth)\nwhile n>9: n=sum(int(c) for c in str(n))\nprint(\"生年月日:\",birth,\"数秘風の数:\",n)\nmeanings={1:\"始まり\",2:\"調和\",3:\"表現\",4:\"安定\",5:\"変化\",6:\"思いやり\",7:\"探求\",8:\"達成\",9:\"まとめ\"}\nprint(\"テーマの参考例:\",meanings[n],\"かもしれません\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "月日から星座を求めて一言を添える（娯楽）",
    "code": "# 月日から星座を求めて一言を添える（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef zodiac(month,day):\n    table=[(1,19,\"やぎ座\"),(2,18,\"みずがめ座\"),(3,20,\"うお座\"),(4,19,\"おひつじ座\"),(5,20,\"おうし座\"),(6,21,\"ふたご座\"),(7,22,\"かに座\"),(8,22,\"しし座\"),(9,22,\"おとめ座\"),(10,23,\"てんびん座\"),(11,22,\"さそり座\"),(12,21,\"いて座\"),(12,31,\"やぎ座\")]\n    for m,d,name in table:\n        if (month,day)<=(m,d): return name\nfor md in [(12,16),(4,5),(1,1)]:\n    print(md,zodiac(*md),\"今日は小さな工夫が参考になるかもしれません\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "生まれ年から干支を求める（娯楽）",
    "code": "# 生まれ年から干支を求める（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\n# 変換・生成・判定の前後を見比べると仕組みが分かりやすくなります。\neto=[\"ねずみ\",\"うし\",\"とら\",\"うさぎ\",\"たつ\",\"へび\",\"うま\",\"ひつじ\",\"さる\",\"とり\",\"いぬ\",\"いのしし\"]\nfor year in [2024,2025,2026,2000]:\n    print(year,\"年:\",eto[(year-4)%12],\"年かもしれません（立春の扱いは簡略化）\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "日付を種にして日替わり運勢を生成する（娯楽）",
    "code": "# 日付を種にして日替わり運勢を生成する（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport hashlib, random\ndate=\"2026-12-16\"; name=\"さくら\"\nseed=int(hashlib.sha256((date+name).encode()).hexdigest()[:8],16)\nrng=random.Random(seed)\nfor label in [\"総合\",\"仕事\",\"金運\",\"健康\"]:\n    print(label,\"★\"*rng.randint(1,5))\nprint(\"同じ日付と名前なら毎回同じ結果になる仕組みです\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "重み付き抽選でおみくじを引く（娯楽）",
    "code": "# 重み付き抽選でおみくじを引く（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nrandom.seed(8)\nfortunes=[\"大吉\",\"中吉\",\"小吉\",\"吉\",\"末吉\",\"凶\"]\nweights=[5,15,20,30,20,10]\nfor i in range(5):\n    print(i+1,\"回目:\",random.choices(fortunes,weights=weights)[0])\nprint(\"重み: 大吉ほど出にくい設定の参考例です\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "名前のハッシュからラッキーカラーを選ぶ（娯楽）",
    "code": "# 名前のハッシュからラッキーカラーを選ぶ（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport hashlib\ncolors=[\"桜色\",\"空色\",\"若草色\",\"山吹色\",\"藤色\",\"珊瑚色\",\"白\",\"藍色\"]\nfor name in [\"さくら\",\"かい\",\"そら\"]:\n    idx=int(hashlib.md5(name.encode()).hexdigest(),16)%len(colors)\n    print(name,\"のラッキーカラー参考例:\",colors[idx])\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "日付と名前からラッキーアイテムを選ぶ（娯楽）",
    "code": "# 日付と名前からラッキーアイテムを選ぶ（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nitems=[\"ハンカチ\",\"小さなノート\",\"温かい飲み物\",\"お気に入りのペン\",\"散歩の靴\",\"本のしおり\"]\nname=\"さくら\"; day=16\nidx=(sum(ord(c) for c in name)+day)%len(items)\nprint(name,\"さん、\",day,\"日のアイテム参考例:\",items[idx])\nprint(\"日が変わると候補も変わる仕組みです\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "質問への回答スコアで性格傾向を診断する（娯楽）",
    "code": "# 質問への回答スコアで性格傾向を診断する（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nanswers=[2,1,2,0,1]  # 0=いいえ 1=どちらでも 2=はい のデモ回答\nquestions=[\"人と話すのが好き\",\"新しい場所へ行きたい\",\"計画より直感を大切にする\",\"休日は外に出たい\",\"大人数が得意\"]\nfor q,a in zip(questions,answers): print(q,a)\nscore=sum(answers)\nprint(\"合計:\",score,\"傾向の参考例:\",\"外向寄りかもしれません\" if score>=7 else \"内向寄りかもしれません\" if score<=3 else \"場面で変わるかもしれません\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "二つの軸で四タイプに分ける診断（娯楽）",
    "code": "# 二つの軸で四タイプに分ける診断（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 軸1: 行動的か慎重か / 軸2: 論理か感情か（デモ値）\naction=8; logic=3\nif action>=5 and logic>=5: kind=\"開拓者タイプ\"\nelif action>=5: kind=\"表現者タイプ\"\nelif logic>=5: kind=\"分析者タイプ\"\nelse: kind=\"調和者タイプ\"\nprint(\"行動スコア:\",action,\"論理スコア:\",logic)\nprint(\"タイプの参考例:\",kind,\"かもしれません\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "二人の名前の共通文字から相性を測る（娯楽）",
    "code": "# 二人の名前の共通文字から相性を測る（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\na=\"さくら\"; b=\"かいと\"\ncommon=set(a)&set(b)\nrate=len(common)/max(len(set(a)|set(b)),1)\nprint(a,b,\"共通の文字:\",common if common else \"なし\")\nprint(\"相性スコア参考例:\",round(50+rate*50),\"点\")\nprint(\"共通点を見つけるきっかけとして楽しんでください\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "選択肢の加算で動物タイプを診断する（娯楽）",
    "code": "# 選択肢の加算で動物タイプを診断する（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nchoices=[\"森\",\"朝\",\"のんびり\"]  # デモ回答\nscores={\"うさぎ\":0,\"ねこ\":0,\"ふくろう\":0,\"いぬ\":0}\ntable={\"森\":{\"ふくろう\":2,\"うさぎ\":1},\"朝\":{\"いぬ\":2,\"うさぎ\":1},\"のんびり\":{\"ねこ\":3}}\nfor c in choices:\n    for animal,point in table[c].items(): scores[animal]+=point\nprint(\"回答:\",choices); print(scores)\nprint(\"タイプ参考例:\",max(scores,key=scores.get),\"かもしれません\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "興味スコアの最大値から向いている分野を示す（娯楽）",
    "code": "# 興味スコアの最大値から向いている分野を示す（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\ninterests={\"ものづくり\":8,\"人と話す\":5,\"調べもの\":9,\"体を動かす\":4,\"表現する\":6}\nranked=sorted(interests.items(),key=lambda x:-x[1])\nfor name,score in ranked: print(name,\"#\"*score,score)\nprint(\"上位の参考例:\",ranked[0][0],\"や\",ranked[1][0],\"が楽しめるかもしれません\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "誕生日を種に守護動物風キャラクターを選ぶ（娯楽）",
    "code": "# 誕生日を種に守護動物風キャラクターを選ぶ（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nanimals=[\"白いふくろう\",\"青い鳥\",\"金のねこ\",\"銀のうさぎ\",\"緑のかめ\",\"赤いきつね\"]\nrng=random.Random(1216)\nprint(\"守護動物の参考例:\",rng.choice(animals))\nprint(\"同じ誕生日なら同じ結果になるよう種を固定しています\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "形容詞と名詞で魔法の名前を生成する（娯楽）",
    "code": "# 形容詞と名詞で魔法の名前を生成する（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nrandom.seed(14)\nadj=[\"月明かりの\",\"星屑の\",\"風読みの\",\"桜色の\"]; noun=[\"賢者\",\"旅人\",\"守り手\",\"歌い手\"]\nfor _ in range(4):\n    print(random.choice(adj)+random.choice(noun))\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "重複しないチーム名を生成する（娯楽）",
    "code": "# 重複しないチーム名を生成する（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nrandom.seed(20)\nplaces=[\"港町\",\"山里\",\"星空\",\"桜丘\"]; animals=[\"うさぎ\",\"たか\",\"ねこ\",\"かめ\"]; suffix=[\"団\",\"隊\",\"クラブ\"]\nnames=set()\nwhile len(names)<5:\n    names.add(random.choice(places)+random.choice(animals)+random.choice(suffix))\nfor name in sorted(names): print(name)\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "業種に合わせた店名候補を生成する（娯楽）",
    "code": "# 業種に合わせた店名候補を生成する（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nrandom.seed(21)\nvocab={\"パン屋\":[\"麦\",\"こむぎ\",\"朝日\"],\"本屋\":[\"しおり\",\"青空\",\"物語\"],\"花屋\":[\"さくら\",\"はな\",\"若葉\"]}\nfor shop,words in vocab.items():\n    print(shop,\":\",random.choice(words)+\"の\"+shop, \"/\", random.choice(words)+\"堂\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "毛色と性格からペットの名前を提案する（娯楽）",
    "code": "# 毛色と性格からペットの名前を提案する（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfeatures={\"白\":\"ゆき\",\"黒\":\"くろ\",\"茶\":\"ちゃちゃ\",\"元気\":\"げんき\",\"穏やか\":\"のん\"}\ncolor=\"白\"; character=\"穏やか\"\nprint(\"毛色からの候補:\",features[color])\nprint(\"性格からの候補:\",features[character])\nprint(\"組み合わせ参考例:\",features[color]+features[character])\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "夢に出た言葉を辞書で引く夢占い風処理（娯楽）",
    "code": "# 夢に出た言葉を辞書で引く夢占い風処理（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndream_dict={\"海\":\"気持ちの広がりの参考例かもしれません\",\"山\":\"目標への道のりの参考例かもしれません\",\"鳥\":\"自由や知らせの参考例かもしれません\",\"雨\":\"休息の参考例かもしれません\"}\ndream=\"海と鳥を見た\"\nfor word,meaning in dream_dict.items():\n    if word in dream: print(word,\":\",meaning)\nprint(\"夢の内容:\",dream)\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "誕生月から花のイメージを選ぶ（娯楽）",
    "code": "# 誕生月から花のイメージを選ぶ（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 実在の誕生花の決まりではなく、季節のイメージによる参考例です\nflowers={1:\"水仙\",2:\"梅\",3:\"桃\",4:\"桜\",5:\"藤\",6:\"紫陽花\",7:\"向日葵\",8:\"朝顔\",9:\"秋桜\",10:\"金木犀\",11:\"菊\",12:\"山茶花\"}\nmonth=12\nprint(month,\"月の花イメージ参考例:\",flowers[month])\nprint(\"季節感を楽しむための例です\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "タロット風に三枚を重複なく引く（娯楽）",
    "code": "# タロット風に三枚を重複なく引く（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\ncards=[\"太陽\",\"月\",\"星\",\"塔\",\"世界\",\"愚者\",\"魔術師\",\"恋人\",\"力\",\"運命の輪\"]\nrandom.seed(16)\ndrawn=random.sample(cards,3)\nfor label,card in zip([\"過去\",\"現在\",\"未来\"],drawn):\n    print(label,\":\",card,\"（参考例として受け取ってください）\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "サイコロ二つの合計で占う（娯楽）",
    "code": "# サイコロ二つの合計で占う（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nrandom.seed(3)\nd1=random.randint(1,6); d2=random.randint(1,6); total=d1+d2\nmessages={2:\"静かに様子を見る参考例\",7:\"バランスを意識する参考例\",12:\"思い切って進む参考例\"}\nprint(\"出目:\",d1,d2,\"合計:\",total)\nprint(messages.get(total,\"小さな一歩を試す参考例かもしれません\"))\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "一週間の運勢風グラフをランダムウォークで描く（娯楽）",
    "code": "# 一週間の運勢風グラフをランダムウォークで描く（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nrandom.seed(12); value=50\nfor day in range(1,8):\n    value=max(0,min(100,value+random.randint(-15,15)))\n    print(day,\"日目\",\"#\"*(value//5),value)\nprint(\"前の日の値から少しずつ動く仕組みです\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   },
   {
    "name": "手のひらの線の長さ風データで傾向を読む（娯楽）",
    "code": "# 手のひらの線の長さ風データで傾向を読む（娯楽）\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nlines={\"生命線風\":8,\"知能線風\":6,\"感情線風\":9}  # デモの長さ\nfor name,length in lines.items(): print(name,\"#\"*length,length)\nlongest=max(lines,key=lines.get)\nprint(\"一番長いのは\",longest,\"。その分野を意識する参考例かもしれません\")\nprint(\"※娯楽・参考例です。結果を断定するものではありません。\")\n"
   }
  ]
 },
 "py42": {
  "label": "予想・占い：株テクニカル（作例）",
  "items": [
   {
    "name": "移動平均のゴールデンクロスを検出する",
    "code": "# 作例データによる参考例です。的中保証なし・投資を勧めるものではありません\n# デモ値を変えれば使えます\ncloses = [102,103,101,104,106,105,107,109,108,111,113,115]\ndef sma(data, n, end):\n    return sum(data[end-n+1:end+1]) / n\nfor i in range(5, len(closes)):\n    short, long_ = sma(closes, 3, i), sma(closes, 6, i)\n    prev_s, prev_l = sma(closes, 3, i-1), sma(closes, 6, i-1)\n    signal = \"GC発生\" if prev_s <= prev_l and short > long_ else \\\n             \"DC発生\" if prev_s >= prev_l and short < long_ else \"-\"\n    print(f\"{i+1}日目 終値{closes[i]} 短期{short:.1f} 長期{long_:.1f} {signal}\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "RSIで買われすぎ・売られすぎ水準を測る",
    "code": "# 作例データによる参考例です。的中保証なし・投資を勧めるものではありません\n# デモ値を変えれば使えます\ncloses = [100,102,101,103,105,104,106,108,107,109,111,110,112,114,113]\ngains, losses = [], []\nfor a, b in zip(closes, closes[1:]):\n    gains.append(max(b - a, 0)); losses.append(max(a - b, 0))\navg_gain = sum(gains[-14:]) / 14\navg_loss = sum(losses[-14:]) / 14\nrsi = 100 - 100 / (1 + avg_gain / avg_loss) if avg_loss else 100\nprint(f\"平均上昇{avg_gain:.2f} 平均下落{avg_loss:.2f} RSI={rsi:.1f}\")\nprint(\"判定:\", \"70超は買われすぎ圏\" if rsi > 70 else \"30未満は売られすぎ圏\" if rsi < 30 else \"中立圏\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "MACDのEMA差とシグナル線の交差を見る",
    "code": "# 作例データによる参考例です。的中保証なし・投資を勧めるものではありません\n# デモ値を変えれば使えます\ncloses = [100,101,103,102,104,106,108,107,109,111,110,112,114,116,115,117]\ndef ema_series(data, n):\n    k, out, e = 2 / (n + 1), [], data[0]\n    for x in data:\n        e = x * k + e * (1 - k); out.append(e)\n    return out\nfast, slow = ema_series(closes, 5), ema_series(closes, 10)  # 短縮した作例期間\nmacd = [f - s for f, s in zip(fast, slow)]\nsignal = ema_series(macd, 4)\nfor i in range(len(closes)):\n    print(f\"{i+1}日目 MACD{macd[i]:+.2f} シグナル{signal[i]:+.2f} ヒスト{macd[i]-signal[i]:+.2f}\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "ボリンジャーバンド内の位置パーセントBを求める",
    "code": "# 作例データによる参考例です。的中保証なし・投資を勧めるものではありません\n# デモ値を変えれば使えます\nimport statistics\ncloses = [98,100,101,99,102,103,101,104,106,105,107,109,108,110,112,111,113,115,114,116]\nwindow = closes[-20:]\nmid = statistics.mean(window)\nsd = statistics.pstdev(window)\nupper, lower = mid + 2 * sd, mid - 2 * sd\npercent_b = (closes[-1] - lower) / (upper - lower)\nprint(f\"中心{mid:.1f} 上限{upper:.1f} 下限{lower:.1f} 現在{closes[-1]}\")\nprint(f\"%B={percent_b:.2f}（1に近いほどバンド上限寄り）\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "出来高の急増を平均と標準偏差で検出する",
    "code": "# 作例データによる参考例です。的中保証なし・投資を勧めるものではありません\n# デモ値を変えれば使えます\nimport statistics\nvolumes = [120,115,130,125,118,122,119,126,121,124,310]  # 千株、最後が当日\npast, today = volumes[:-1], volumes[-1]\nmean, sd = statistics.mean(past), statistics.pstdev(past)\nz = (today - mean) / sd\nprint(f\"過去平均{mean:.0f}千株 当日{today}千株 倍率{today/mean:.1f}倍 z値{z:.1f}\")\nprint(\"判定:\", \"急増\" if z > 2 else \"やや多い\" if z > 1 else \"通常範囲\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "ローソク足の形から包み足と十字線を分類する",
    "code": "# 作例データによる参考例です。的中保証なし・投資を勧めるものではありません\n# デモ値を変えれば使えます（始値,高値,安値,終値）\ncandles = [(100,103,99,102), (102,106,101,105), (105,106,100,101), (101,102,100,101.2)]\nfor i, (o, h, l, c) in enumerate(candles):\n    body = abs(c - o); rng = h - l\n    if body / rng < 0.1:\n        shape = \"十字線（迷い）\"\n    elif i > 0 and c > o and candles[i-1][3] < candles[i-1][0] and c > candles[i-1][0]:\n        shape = \"陽の包み足\"\n    elif c > o:\n        shape = \"陽線\"\n    else:\n        shape = \"陰線\"\n    print(f\"{i+1}本目 {shape} 実体{body:.1f}/値幅{rng:.1f}\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "直近の高値安値から節目までの距離を測る",
    "code": "# 作例データによる参考例です。的中保証なし・投資を勧めるものではありません\n# デモ値を変えれば使えます\nhighs = [108,110,109,112,111,113,112,114]\nlows = [101,102,100,103,102,104,103,105]\nprice = 112.5\nresistance, support = max(highs), min(lows)\nprint(f\"上値の節目{resistance}まであと{(resistance/price-1)*100:.1f}%\")\nprint(f\"下値の節目{support}まであと{(1-support/price)*100:.1f}%\")\nposition = (price - support) / (resistance - support)\nprint(f\"レンジ内の位置 {position*100:.0f}%（0=下限 100=上限）\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "移動平均からの乖離率で過熱度をスコア化する",
    "code": "# 作例データによる参考例です。的中保証なし・投資を勧めるものではありません\n# デモ値を変えれば使えます\nstocks = {\"A社\": (1250, 1180), \"B社\": (860, 890), \"C社\": (3420, 3100)}  # 現在値, 25日平均\nfor name, (price, ma) in stocks.items():\n    dev = (price / ma - 1) * 100\n    heat = min(100, abs(dev) * 10)\n    print(f\"{name}: 乖離率{dev:+.1f}% 過熱スコア{heat:.0f}/100\")\nprint(\"乖離が大きいほど平均へ戻る力も意識されます（一般論）\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "値上がり率モメンタムで銘柄を順位付けする",
    "code": "# 作例データによる参考例です。的中保証なし・投資を勧めるものではありません\n# デモ値を変えれば使えます（20日前→現在）\nstocks = {\"A社\": (1000, 1120), \"B社\": (2500, 2420), \"C社\": (780, 905), \"D社\": (4100, 4300)}\nranked = sorted(stocks.items(), key=lambda kv: kv[1][1]/kv[1][0], reverse=True)\nfor rank, (name, (old, new)) in enumerate(ranked, 1):\n    print(f\"{rank}位 {name}: {(new/old-1)*100:+.1f}%\")\nprint(\"上昇が続く保証はなく、反転することもあります\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "ATRで値動きの大きさを測るボラティリティ計算",
    "code": "# 作例データによる参考例です。的中保証なし・投資を勧めるものではありません\n# デモ値を変えれば使えます（高値,安値,終値）\nbars = [(105,100,103),(107,102,106),(106,101,102),(108,103,107),(110,104,109)]\ntrs = []\nfor i, (h, l, c) in enumerate(bars):\n    prev_c = bars[i-1][2] if i else c\n    trs.append(max(h - l, abs(h - prev_c), abs(l - prev_c)))\natr = sum(trs) / len(trs)\nprint(\"トゥルーレンジ:\", trs)\nprint(f\"ATR={atr:.1f}円（終値{bars[-1][2]}円の{atr/bars[-1][2]*100:.1f}%が1日の値幅目安）\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   }
  ]
 },
 "py43": {
  "label": "予想・占い：競馬（作例）",
  "items": [
   {
    "name": "走破タイムを基準タイムとの差で指数化する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます\nbase_time = 95.0   # 同条件の基準タイム（秒）\nhorses = [(\"アオゾラ\", 94.2), (\"カゼノタニ\", 95.6), (\"ホシノウミ\", 93.8), (\"ユキノハナ\", 96.1)]\nfor name, t in sorted(horses, key=lambda x: x[1]):\n    index = 100 + (base_time - t) * 10   # 0.1秒=1点\n    print(f\"{name}: {t}秒 タイム指数{index:.0f}\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "上がり3ハロンと道中位置から末脚スコアを作る",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（上がり3F秒, 4角位置/頭数）\nhorses = [(\"アオゾラ\", 34.1, 3), (\"カゼノタニ\", 33.6, 9), (\"ホシノウミ\", 34.8, 2)]\nfield = 12\nfor name, last3, pos in horses:\n    speed_score = (36.0 - last3) * 20\n    position_bonus = (field - pos) * 1.5\n    print(f\"{name}: 末脚{last3}秒 位置{pos}番手 合計{speed_score+position_bonus:.0f}点\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "重馬場での実績率から馬場適性を推定する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（重馬場の出走数, 3着以内回数）\nhorses = [(\"アオゾラ\", 6, 4), (\"カゼノタニ\", 2, 2), (\"ホシノウミ\", 8, 2)]\nfor name, runs, placed in horses:\n    # 出走数が少ない馬は全体平均0.3へ寄せる（ベイズ的な縮小）\n    rate = (placed + 3) / (runs + 10)\n    print(f\"{name}: 重馬場{runs}戦{placed}回3着内 補正適性{rate*100:.0f}%\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "距離帯ごとの成績から距離適性を比べる",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（距離帯: (出走, 3着以内)）\nrecord = {\"アオゾラ\": {\"短距離\": (5,1), \"マイル\": (6,4), \"中距離\": (4,2)},\n          \"ホシノウミ\": {\"短距離\": (3,2), \"マイル\": (5,2), \"中距離\": (7,5)}}\ntoday = \"マイル\"\nfor name, bands in record.items():\n    runs, placed = bands[today]\n    best = max(bands, key=lambda b: bands[b][1]/bands[b][0])\n    print(f\"{name}: 今日の{today}は{runs}戦{placed}回3着内 / 得意は{best}\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "騎手と競馬場の相性勝率を集計する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（騎手, 場所, 着順）\nresults = [(\"騎手A\",\"東京\",1),(\"騎手A\",\"東京\",3),(\"騎手A\",\"中山\",5),\n           (\"騎手B\",\"東京\",2),(\"騎手B\",\"東京\",1),(\"騎手A\",\"東京\",2)]\nfrom collections import defaultdict\nstats = defaultdict(lambda: [0, 0])\nfor jockey, place, rank in results:\n    stats[(jockey, place)][0] += 1\n    if rank <= 3:\n        stats[(jockey, place)][1] += 1\nfor (jockey, place), (runs, placed) in sorted(stats.items()):\n    print(f\"{jockey}@{place}: {runs}戦{placed}回3着内 ({placed/runs*100:.0f}%)\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "斤量の増減をタイム換算して補正する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（前走タイム秒, 前走斤量, 今回斤量）\nhorses = [(\"アオゾラ\", 94.2, 55, 57), (\"カゼノタニ\", 95.0, 57, 55), (\"ホシノウミ\", 94.8, 56, 56)]\nfor name, t, before, now in horses:\n    # 斤量1kg ≒ 0.2秒として換算する簡易モデル\n    adjusted = t + (now - before) * 0.2\n    print(f\"{name}: 前走{t}秒 斤量{before}→{now}kg 補正後{adjusted:.1f}秒\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "逃げ馬の数からレースのペース展開を予想する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます\nstyles = {\"アオゾラ\": \"逃げ\", \"カゼノタニ\": \"差し\", \"ホシノウミ\": \"先行\",\n          \"ユキノハナ\": \"逃げ\", \"ツキノカケ\": \"追込\", \"ソラノイロ\": \"先行\"}\nleaders = [n for n, s in styles.items() if s == \"逃げ\"]\nprint(\"逃げ馬:\", leaders)\nif len(leaders) >= 2:\n    print(\"展開予想: ハイペースになりやすく、差し・追込に流れが向きやすい\")\nelif len(leaders) == 1:\n    print(\"展開予想: 単騎逃げでスローペース、前残りに注意\")\nelse:\n    print(\"展開予想: 逃げ不在で出方次第\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "休養間隔から仕上がり具合の目安を判定する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます\nfrom datetime import date\ntoday = date(2026, 12, 20)\nhorses = [(\"アオゾラ\", date(2026, 11, 29)), (\"カゼノタニ\", date(2026, 9, 6)),\n          (\"ホシノウミ\", date(2026, 12, 13))]\nfor name, last in horses:\n    weeks = (today - last).days // 7\n    state = \"連戦で疲れ注意\" if weeks <= 1 else \"適度な間隔\" if weeks <= 8 else \"休み明けで割引も\"\n    print(f\"{name}: 前走から{weeks}週 [{state}]\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   }
  ]
 },
 "py44": {
  "label": "予想・占い：競輪（作例）",
  "items": [
   {
    "name": "ライン構成と先行力で競輪の展開スコアを作る",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（選手, ライン, 脚質, 先行力0-10）\nriders = [(\"選手A\",1,\"逃げ\",9),(\"選手B\",1,\"差し\",5),(\"選手C\",2,\"捲り\",8),(\"選手D\",2,\"差し\",6)]\nfrom collections import defaultdict\nlines = defaultdict(list)\nfor name, line, style, power in riders:\n    lines[line].append((name, style, power))\nfor line, members in sorted(lines.items()):\n    score = sum(p for _,_,p in members) + (3 if any(s==\"逃げ\" for _,s,_ in members) else 0)\n    print(f\"{line}ライン {members} 展開スコア{score}\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "競走得点の差を標準化して力関係を比べる",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます\nimport statistics\nscores = {\"選手A\": 112.4, \"選手B\": 108.9, \"選手C\": 105.2, \"選手D\": 110.7}\nmean, sd = statistics.mean(scores.values()), statistics.pstdev(scores.values())\nfor name, s in sorted(scores.items(), key=lambda kv: -kv[1]):\n    print(f\"{name}: 得点{s} 平均との差{s-mean:+.1f} z値{(s-mean)/sd:+.2f}\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "バンク周長ごとの成績から得意バンクを判定する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（周長m: (出走, 3着以内)）\nrecord = {\"選手A\": {333:(8,5), 400:(10,4), 500:(4,1)},\n          \"選手C\": {333:(6,2), 400:(9,6), 500:(5,3)}}\ntoday_bank = 400\nfor name, banks in record.items():\n    runs, placed = banks[today_bank]\n    print(f\"{name}: {today_bank}mバンク {runs}戦{placed}回3着内 ({placed/runs*100:.0f}%)\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "脚質の組み合わせから捲りが決まる展開を読む",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます\nfield = {\"逃げ\": 1, \"先行\": 2, \"捲り\": 3, \"差し\": 3}\nprint(\"脚質分布:\", field)\nif field[\"捲り\"] >= 3 and field[\"逃げ\"] <= 1:\n    print(\"展開: 捲り勢が多く、最終周回で外から一気に動く展開も\")\nelif field[\"逃げ\"] >= 2:\n    print(\"展開: 先行争いでペースが上がり、差しが届きやすい\")\nelse:\n    print(\"展開: 標準的な流れ\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "直近着順を新しい順に重く平均する調子指数",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（古い順の着順）\nform = {\"選手A\": [5,4,2,1,2], \"選手B\": [1,2,4,5,6], \"選手C\": [3,3,3,2,3]}\nfor name, ranks in form.items():\n    weights = [0.5 ** (len(ranks)-1-i) for i in range(len(ranks))]\n    weighted = sum(r*w for r,w in zip(ranks, weights)) / sum(weights)\n    print(f\"{name}: 着順{ranks} 加重平均{weighted:.2f}（小さいほど好調）\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "車番ごとの3着内率バイアスを集計する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（過去レースの3着以内車番）\nresults = [[1,3,5],[2,1,4],[1,2,7],[3,1,2],[1,5,6],[2,3,1],[4,1,3],[1,2,5]]\nfrom collections import Counter\ncount = Counter(car for race in results for car in race)\nfor car in range(1, 8):\n    print(f\"{car}番車: 3着内{count[car]}回 / {len(results)}レース ({count[car]/len(results)*100:.0f}%)\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "上がりタイムと位置取りで決め手指数を作る",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（上がりタイム秒, 最終ホーム位置）\nriders = [(\"選手A\", 11.2, 2), (\"選手B\", 10.8, 6), (\"選手C\", 11.5, 1)]\nfor name, last, pos in riders:\n    index = (12.0 - last) * 50 - (pos - 1) * 4\n    print(f\"{name}: 上がり{last}秒 位置{pos}番手 決め手指数{index:.0f}\")\nprint(\"位置が前で上がりも速い選手が指数上位になります\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   }
  ]
 },
 "py45": {
  "label": "予想・占い：競艇・ボート（作例）",
  "items": [
   {
    "name": "モーター2連率と展示タイムを合成して評価する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（モーター2連率%, 展示タイム秒）\nboats = {1:(42.0,6.72), 2:(35.5,6.68), 3:(48.2,6.80), 4:(28.0,6.75)}\nbest_time = min(t for _, t in boats.values())\nfor no, (rate, t) in boats.items():\n    score = rate - (t - best_time) * 100   # 展示0.01秒遅れ=-1点\n    print(f\"{no}号艇: 2連率{rate}% 展示{t}秒 合成スコア{score:.1f}\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "コース別の勝率から進入コースの有利さを測る",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（コース: (出走, 1着)）\nstats = {1:(200,110), 2:(200,30), 3:(200,24), 4:(200,20), 5:(200,10), 6:(200,6)}\nfor course, (runs, wins) in stats.items():\n    print(f\"{course}コース: 勝率{wins/runs*100:.1f}%\")\nprint(\"インが強い水面では1コースの逃げが中心になります（一般傾向）\")\nprint(f\"1コースと6コースの勝率差は{stats[1][1]/2-stats[6][1]/2:.0f}ポイントです\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "スタートタイミングの平均とばらつきを評価する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（スタートタイミング秒）\nimport statistics\nstarts = {\"選手A\":[0.12,0.15,0.10,0.18,0.13], \"選手B\":[0.08,0.22,0.05,0.25,0.14]}\nfor name, times in starts.items():\n    print(f\"{name}: 平均{statistics.mean(times):.2f}秒 ばらつき{statistics.pstdev(times):.2f}\")\n    print(\"  安定型\" if statistics.pstdev(times) < 0.04 else \"  ムラ型（早い時と遅い時の差が大きい）\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "風向と潮位から水面コンディションを補正する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます\nwind_speed, wind_dir = 5, \"向かい風\"   # m/s\ntide = \"満潮\"                          # 満潮/干潮/中間\nscore = {\"1コース逃げ\": 70, \"差し\": 50, \"捲り\": 45}\nif wind_dir == \"向かい風\" and wind_speed >= 4:\n    score[\"差し\"] += 12; score[\"1コース逃げ\"] -= 8\nif tide == \"満潮\":\n    score[\"捲り\"] += 6\nfor style, s in sorted(score.items(), key=lambda kv: -kv[1]):\n    print(f\"{style}: 展開スコア{s}\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "選手の級別と当地勝率を組み合わせて評価する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます\ngrade_point = {\"A1\": 30, \"A2\": 22, \"B1\": 14, \"B2\": 6}\nracers = [(\"選手A\",\"A1\",7.20), (\"選手B\",\"B1\",6.85), (\"選手C\",\"A2\",7.05)]\nfor name, grade, local_rate in racers:\n    score = grade_point[grade] + local_rate * 8\n    print(f\"{name}: {grade}級 当地勝率{local_rate} 評価{score:.0f}点\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "チルト角度と展示航走から伸び足を判定する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（チルト角度, 展示タイム秒）\nboats = {1:(0.0,6.70), 2:(1.0,6.66), 3:(-0.5,6.74), 4:(2.0,6.62)}\nfor no, (tilt, t) in boats.items():\n    kind = \"伸び型\" if tilt >= 1.0 else \"回り足型\" if tilt <= -0.5 else \"標準型\"\n    print(f\"{no}号艇: チルト{tilt}度 展示{t}秒 [{kind}]\")\nprint(\"チルトを上げると直線の伸びが増し、回り足は落ちやすいとされます\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   }
  ]
 },
 "py46": {
  "label": "予想・占い：オートレース（作例）",
  "items": [
   {
    "name": "ハンデ距離をタイム換算して実質の力関係を見る",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（平均競走タイム秒, ハンデm）\nracers = [(\"選手A\", 88.5, 0), (\"選手B\", 87.9, 20), (\"選手C\", 87.2, 40)]\nfor name, t, handicap in racers:\n    # 10m ≒ 0.35秒として換算する簡易モデル\n    adjusted = t + handicap / 10 * 0.35\n    print(f\"{name}: タイム{t}秒 ハンデ{handicap}m 換算後{adjusted:.2f}秒\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "試走タイムの順位と前日との変化を見る",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます（前日試走, 当日試走）\ntrial = {\"選手A\":(3.38,3.34), \"選手B\":(3.35,3.37), \"選手C\":(3.42,3.36)}\nranked = sorted(trial.items(), key=lambda kv: kv[1][1])\nfor rank, (name, (before, today)) in enumerate(ranked, 1):\n    print(f\"{rank}位 {name}: 当日{today}秒（前日比{today-before:+.2f}秒）\")\nprint(\"試走が速くても本番のスタート次第で結果は変わります\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "路面温度とタイヤの相性で評価を補正する",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます\nroad_temp = 38   # 路面温度(℃)\nracers = [(\"選手A\", \"高温に強い\", 80), (\"選手B\", \"低温に強い\", 82), (\"選手C\", \"標準\", 78)]\nfor name, tire, base in racers:\n    adjust = 6 if (road_temp >= 35 and tire == \"高温に強い\") else \\\n             -6 if (road_temp >= 35 and tire == \"低温に強い\") else 0\n    print(f\"{name}: 基本{base}点 路面{road_temp}℃補正{adjust:+} → {base+adjust}点\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   },
   {
    "name": "平均競走タイムの偏差で選手を格付けする",
    "code": "# 作例データによる参考例です。的中保証なし。公営競技は20歳になってから\n# デモ値を変えれば使えます\nimport statistics\ntimes = {\"選手A\":88.1, \"選手B\":87.6, \"選手C\":89.0, \"選手D\":87.9, \"選手E\":88.8}\nmean, sd = statistics.mean(times.values()), statistics.pstdev(times.values())\nfor name, t in sorted(times.items(), key=lambda kv: kv[1]):\n    print(f\"{name}: {t}秒 平均より{mean-t:+.1f}秒 偏差値{50+(mean-t)/sd*10:.0f}\")\nprint(\"※作例データの参考例です。的中保証なし。20歳になってから\")\n"
   }
  ]
 },
 "py47": {
  "label": "予想・占い：スポーツ勝敗（作例）",
  "items": [
   {
    "name": "Eloレーティングで勝率を予測し試合後に更新する",
    "code": "# 作例データによる参考例です。的中保証なし・参考例\n# デモ値を変えれば使えます\ndef win_prob(a, b):\n    return 1 / (1 + 10 ** ((b - a) / 400))\nteam_a, team_b = 1650, 1580\np = win_prob(team_a, team_b)\nprint(f\"A({team_a}) vs B({team_b}) Aの勝率予測 {p*100:.1f}%\")\nk = 32\nnew_a = team_a + k * (1 - p)   # Aが勝った場合\nprint(f\"Aが勝つとレーティング {team_a}→{new_a:.0f}\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "ポアソン分布でサッカーのスコア確率を出す",
    "code": "# 作例データによる参考例です。的中保証なし・参考例\n# デモ値を変えれば使えます（平均得点）\nimport math\ndef poisson(lam, k):\n    return math.exp(-lam) * lam ** k / math.factorial(k)\nhome_xg, away_xg = 1.6, 1.1\nwin = draw = lose = 0\nfor h in range(7):\n    for a in range(7):\n        p = poisson(home_xg, h) * poisson(away_xg, a)\n        if h > a: win += p\n        elif h == a: draw += p\n        else: lose += p\nprint(f\"ホーム勝ち{win*100:.0f}% 引き分け{draw*100:.0f}% アウェイ勝ち{lose*100:.0f}%\")\nprint(f\"1-0の確率 {poisson(home_xg,1)*poisson(away_xg,0)*100:.1f}%\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "先発投手の防御率と打線OPSで野球を評価する",
    "code": "# 作例データによる参考例です。的中保証なし・参考例\n# デモ値を変えれば使えます\nteams = {\"Aチーム\": {\"防御率\": 2.85, \"OPS\": 0.742}, \"Bチーム\": {\"防御率\": 3.60, \"OPS\": 0.801}}\nfor name, s in teams.items():\n    # 失点期待と得点期待の簡易合成\n    expected_runs = s[\"OPS\"] * 6.0\n    expected_allowed = s[\"防御率\"] * 0.95\n    print(f\"{name}: 得点期待{expected_runs:.1f} 失点期待{expected_allowed:.1f} 差{expected_runs-expected_allowed:+.1f}\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "サーブキープ率からテニスのゲーム勝率を求める",
    "code": "# 作例データによる参考例です。的中保証なし・参考例\n# デモ値を変えれば使えます\ndef game_win(p):\n    # 1ポイント勝率pからゲーム勝率（デュース込みの公式）\n    q = 1 - p\n    return p**4 * (1 + 4*q + 10*q**2) + 20 * p**3 * q**3 * p**2 / (p**2 + q**2)\nfor p in (0.55, 0.60, 0.65, 0.70):\n    print(f\"サーブ時ポイント勝率{p*100:.0f}% → ゲームキープ率{game_win(p)*100:.1f}%\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "ペースと効率からバスケの得点を予測する",
    "code": "# 作例データによる参考例です。的中保証なし・参考例\n# デモ値を変えれば使えます（100ポゼッションあたり得点, 1試合のポゼッション数）\nteams = {\"Aチーム\": (112.5, 98), \"Bチーム\": (108.2, 102)}\nfor name, (rating, pace) in teams.items():\n    print(f\"{name}: 予測得点 約{rating*pace/100:.0f}点\")\nprint(\"ペースが速い試合ほど両チームの得点が伸びます\")\nprint(\"守備の効率（被得点）も合わせると勝敗予測に近づきます\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "対戦相性の勝敗記録から相撲の一番を占う",
    "code": "# 作例データによる参考例です。的中保証なし・参考例\n# デモ値を変えれば使えます\n# 過去の対戦: 力士Aの7勝3敗、今場所の星: A 9勝2敗 B 7勝4敗\na_wins, b_wins = 7, 3\nhead_to_head = (a_wins + 2) / (a_wins + b_wins + 4)   # 少標本を平均へ寄せる\nform_a, form_b = 9/11, 7/11\nprob_a = 0.6 * head_to_head + 0.4 * form_a / (form_a + form_b)\nprint(f\"対戦相性の補正勝率{head_to_head*100:.0f}%\")\nprint(f\"力士Aの勝率予測 {prob_a*100:.0f}% / 力士B {(1-prob_a)*100:.0f}%\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   }
  ]
 },
 "py48": {
  "label": "予想・占い：占い（作例）",
  "items": [
   {
    "name": "日付を種にした再現性のあるおみくじを引く",
    "code": "# 作例データによる参考例です。的中保証なし・占いは娯楽としてお楽しみください\n# デモ値を変えれば使えます\nimport random, hashlib\nname, today = \"さくら\", \"2026-12-16\"\nseed = int(hashlib.sha256((name + today).encode()).hexdigest()[:8], 16)\nrng = random.Random(seed)\nfortunes = [\"大吉\", \"中吉\", \"小吉\", \"吉\", \"末吉\"]\nweights = [15, 25, 25, 25, 10]\nresult = rng.choices(fortunes, weights=weights)[0]\nprint(f\"{name}さんの{today}のおみくじ: {result}\")\nprint(\"ラッキーカラー:\", rng.choice([\"赤\", \"青\", \"黄\", \"緑\", \"白\"]))\nprint(\"同じ名前と日付なら同じ結果になります\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "星座の元素分類から相性を判定する",
    "code": "# 作例データによる参考例です。的中保証なし・占いは娯楽としてお楽しみください\n# デモ値を変えれば使えます\nelements = {\"牡羊座\":\"火\",\"獅子座\":\"火\",\"射手座\":\"火\",\"牡牛座\":\"地\",\"乙女座\":\"地\",\"山羊座\":\"地\",\n            \"双子座\":\"風\",\"天秤座\":\"風\",\"水瓶座\":\"風\",\"蟹座\":\"水\",\"蠍座\":\"水\",\"魚座\":\"水\"}\ngood_pairs = {frozenset((\"火\",\"風\")), frozenset((\"地\",\"水\"))}\na, b = \"牡羊座\", \"天秤座\"\nea, eb = elements[a], elements[b]\nif ea == eb:\n    judge = \"同じ元素で息が合いやすい\"\nelif frozenset((ea, eb)) in good_pairs:\n    judge = \"相性の良い組み合わせとされます\"\nelse:\n    judge = \"刺激し合う組み合わせとされます\"\nprint(f\"{a}({ea}) × {b}({eb}): {judge}\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "生年月日の数秘術ライフパスナンバーを求める",
    "code": "# 作例データによる参考例です。的中保証なし・占いは娯楽としてお楽しみください\n# デモ値を変えれば使えます\nbirth = \"1995-04-23\"\ndigits = [int(c) for c in birth if c.isdigit()]\ntotal = sum(digits)\nwhile total > 9 and total not in (11, 22):   # マスターナンバーは残す流派\n    total = sum(int(c) for c in str(total))\nmeanings = {1:\"開拓者\",2:\"調和\",3:\"表現\",4:\"堅実\",5:\"自由\",6:\"愛情\",7:\"探求\",8:\"達成\",9:\"博愛\",\n            11:\"直感\",22:\"大成\"}\nprint(f\"{birth} のライフパスナンバー: {total}（{meanings[total]}）\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "干支の三合と六合で相性を判定する",
    "code": "# 作例データによる参考例です。的中保証なし・占いは娯楽としてお楽しみください\n# デモ値を変えれば使えます\neto = [\"子\",\"丑\",\"寅\",\"卯\",\"辰\",\"巳\",\"午\",\"未\",\"申\",\"酉\",\"戌\",\"亥\"]\ndef eto_of(year):\n    return eto[(year - 4) % 12]\nsangou = [{\"申\",\"子\",\"辰\"}, {\"亥\",\"卯\",\"未\"}, {\"寅\",\"午\",\"戌\"}, {\"巳\",\"酉\",\"丑\"}]\nrikugou = [(\"子\",\"丑\"),(\"寅\",\"亥\"),(\"卯\",\"戌\"),(\"辰\",\"酉\"),(\"巳\",\"申\"),(\"午\",\"未\")]\na, b = eto_of(1996), eto_of(2000)\nprint(f\"1996年生まれ:{a} 2000年生まれ:{b}\")\nif any({a, b} <= group for group in sangou):\n    print(\"三合の関係（相性が良いとされます）\")\nelif (a, b) in rikugou or (b, a) in rikugou:\n    print(\"六合の関係（支え合うとされます）\")\nelse:\n    print(\"特別な組み合わせではありません\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "タロット3枚引きで過去・現在・未来を読む",
    "code": "# 作例データによる参考例です。的中保証なし・占いは娯楽としてお楽しみください\n# デモ値を変えれば使えます\nimport random\nmajor = [\"愚者\",\"魔術師\",\"女教皇\",\"女帝\",\"皇帝\",\"教皇\",\"恋人\",\"戦車\",\"力\",\"隠者\",\n         \"運命の輪\",\"正義\",\"吊るされた男\",\"死神\",\"節制\",\"悪魔\",\"塔\",\"星\",\"月\",\"太陽\",\"審判\",\"世界\"]\nrng = random.Random(20261216)\ndrawn = rng.sample(major, 3)   # 重複なしで3枚\nfor position, card in zip([\"過去\", \"現在\", \"未来\"], drawn):\n    direction = rng.choice([\"正位置\", \"逆位置\"])\n    print(f\"{position}: {card}（{direction}）\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "夢のキーワードから夢占いの意味を検索する",
    "code": "# 作例データによる参考例です。的中保証なし・占いは娯楽としてお楽しみください\n# デモ値を変えれば使えます\ndream_dict = {\"空を飛ぶ\": \"自由や解放感への憧れとされます\",\n              \"歯が抜ける\": \"変化や不安の表れとされます\",\n              \"海\": \"感情の広がりや無意識とされます\",\n              \"追いかけられる\": \"避けたい課題があるサインとされます\",\n              \"花が咲く\": \"努力が実る兆しとされます\"}\ndream = \"昨夜、海の上を空を飛ぶ夢を見た\"\nhits = [k for k in dream_dict if k in dream]\nfor k in hits:\n    print(f\"「{k}」: {dream_dict[k]}\")\nif not hits:\n    print(\"辞書にないキーワードでした\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "五行の相生関係からラッキーカラーを選ぶ",
    "code": "# 作例データによる参考例です。的中保証なし・占いは娯楽としてお楽しみください\n# デモ値を変えれば使えます\n# 相生: 木→火→土→金→水→木（前のものが次を生む）\ngenerates = {\"木\": \"火\", \"火\": \"土\", \"土\": \"金\", \"金\": \"水\", \"水\": \"木\"}\ncolors = {\"木\": \"緑\", \"火\": \"赤\", \"土\": \"黄\", \"金\": \"白\", \"水\": \"黒・青\"}\nmy_element = \"木\"\nhelper = [k for k, v in generates.items() if v == my_element][0]\nprint(f\"あなたの属性: {my_element}（{colors[my_element]}）\")\nprint(f\"力をくれる属性: {helper} → ラッキーカラーは{colors[helper]}\")\nprint(f\"伸ばす属性: {generates[my_element]} → {colors[generates[my_element]]}もおすすめ\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "誕生月から誕生石と誕生花を引く",
    "code": "# 作例データによる参考例です。的中保証なし・占いは娯楽としてお楽しみください\n# デモ値を変えれば使えます\ntable = {1:(\"ガーネット\",\"スノードロップ\"),2:(\"アメジスト\",\"梅\"),3:(\"アクアマリン\",\"桜\"),\n         4:(\"ダイヤモンド\",\"チューリップ\"),5:(\"エメラルド\",\"すずらん\"),6:(\"真珠\",\"バラ\"),\n         7:(\"ルビー\",\"ひまわり\"),8:(\"ペリドット\",\"グラジオラス\"),9:(\"サファイア\",\"コスモス\"),\n         10:(\"オパール\",\"金木犀\"),11:(\"トパーズ\",\"菊\"),12:(\"ターコイズ\",\"ポインセチア\")}\nmonth = 12\nstone, flower = table[month]\nprint(f\"{month}月生まれの誕生石: {stone} / 誕生花: {flower}\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   },
   {
    "name": "日付から六十干支の日柱を求める四柱推命風計算",
    "code": "# 作例データによる参考例です。的中保証なし・占いは娯楽としてお楽しみください\n# デモ値を変えれば使えます\nfrom datetime import date\nstems = \"甲乙丙丁戊己庚辛壬癸\"\nbranches = \"子丑寅卯辰巳午未申酉戌亥\"\n# 基準日 2000-01-01 は戊午（干支番号54）とされる\nbase = date(2000, 1, 1)\ntarget = date(2026, 12, 16)\nindex = (54 + (target - base).days) % 60\nprint(f\"{target} の日柱: {stems[index % 10]}{branches[index % 12]}（六十干支の{index+1}番目）\")\nprint(f\"日干は{stems[index % 10]}、五行では{'木火土金水'[index % 10 // 2]}に属します\")\nprint(\"※作例データの参考例です。的中保証なし\")\n"
   }
  ]
 },
 "py49": {
  "label": "予想モデルの仕組み",
  "items": [
   {
    "name": "移動平均クロスで株価トレンドを見る",
    "code": "# 移動平均クロスで株価トレンドを見る\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nprices=[100,102,101,104,107,106,110,113,112,116,120,118]\ndef ma(data,n,i):\n    w=data[max(0,i-n+1):i+1]; return sum(w)/len(w)\nfor i,p in enumerate(prices):\n    short,long=ma(prices,3,i),ma(prices,6,i)\n    signal=\"短期が上\" if short>long else \"短期が下\"\n    print(f\"{i+1}日目 価格{p} 短期平均{short:.1f} 長期平均{long:.1f} {signal}\")\nprint(\"短期が長期を上抜くのがゴールデンクロスの考え方\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "RSI風指標で買われ過ぎを測る",
    "code": "prices=[100,103,102,106,105,109,112,111,115,118,117,121,124,123]\ngains=[]; losses=[]\nfor a,b in zip(prices,prices[1:]):\n    gains.append(max(b-a,0)); losses.append(max(a-b,0))\navg_gain=sum(gains[-7:])/7; avg_loss=sum(losses[-7:])/7\nrs=avg_gain/avg_loss if avg_loss else 999\nrsi=100-100/(1+rs)\nprint(\"直近の上昇幅:\",gains[-7:],\"下落幅:\",losses[-7:])\nprint(f\"平均上昇{avg_gain:.2f} 平均下落{avg_loss:.2f} RSI={rsi:.1f}\")\nprint(\"目安: 70超で買われ過ぎ、30未満で売られ過ぎと言われる\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "MACDでトレンドの勢いを測る",
    "code": "prices=[100,101,103,102,105,108,107,110,114,113,117,121,120,124]\ndef ema_series(data,span):\n    k=2/(span+1); out=[data[0]]\n    for v in data[1:]: out.append(v*k+out[-1]*(1-k))\n    return out\nfast=ema_series(prices,5); slow=ema_series(prices,10)\nmacd=[f-s for f,s in zip(fast,slow)]\nsignal=ema_series(macd,4)\nfor i in range(len(prices)):\n    print(f\"{i+1}日目 価格{prices[i]} MACD{macd[i]:+.2f} シグナル{signal[i]:+.2f} ヒスト{macd[i]-signal[i]:+.2f}\")\nprint(\"MACDがシグナルを上抜くと勢いが強まったと読む\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "ボリンジャーバンドで価格の散らばりを見る",
    "code": "import math\nprices=[100,102,101,103,105,104,106,108,107,109,112,130]\nwindow=prices[-10:]\nmean=sum(window)/len(window)\nsd=math.sqrt(sum((x-mean)**2 for x in window)/len(window))\nprint(f\"平均{mean:.1f} 標準偏差{sd:.1f}\")\nprint(f\"+2σ={mean+2*sd:.1f} -2σ={mean-2*sd:.1f}\")\nfor p in prices:\n    z=(p-mean)/sd\n    print(f\"価格{p} 平均から{z:+.2f}σ\", \"← バンド外\" if abs(z)>2 else \"\")\nprint(\"バンド外は珍しい動きの目印（必ず戻るわけではない）\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "モメンタム（収益率）で銘柄を比べる",
    "code": "# モメンタム（収益率）で銘柄を比べる\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nstocks={\"A社\":[100,105,110,118],\"B社\":[200,198,202,205],\"C社\":[50,55,52,60]}\nfor name,prices in stocks.items():\n    total=(prices[-1]/prices[0]-1)*100\n    daily=[round((b/a-1)*100,1) for a,b in zip(prices,prices[1:])]\n    print(f\"{name}: 日次収益率{daily}% 期間合計{total:+.1f}%\")\nranked=sorted(stocks,key=lambda k:stocks[k][-1]/stocks[k][0],reverse=True)\nprint(\"勢いの順:\",ranked)\nprint(\"上がっているものが上がり続ける傾向を狙うのがモメンタム\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "平均回帰のzスコアで割安・割高を見る",
    "code": "import math\nprices=[100,102,98,101,99,100,103,97,100,82]\nmean=sum(prices)/len(prices)\nsd=math.sqrt(sum((x-mean)**2 for x in prices)/len(prices))\nprint(f\"平均{mean:.1f} 標準偏差{sd:.1f}\")\nfor p in prices:\n    print(f\"価格{p} z={(p-mean)/sd:+.2f}\")\nprint(\"zが大きく負なら平均よりかなり下＝戻るかも、という仮説\")\nprint(\"ただし業績悪化なら平均自体が下がるので注意\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "VWAP（出来高加重平均価格）を計算する",
    "code": "# VWAP（出来高加重平均価格）を計算する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\ntrades=[(100,500),(102,300),(101,800),(105,200),(103,600)]\ntotal_value=sum(p*v for p,v in trades)\ntotal_volume=sum(v for p,v in trades)\nvwap=total_value/total_volume\nsimple=sum(p for p,v in trades)/len(trades)\nfor p,v in trades: print(f\"価格{p} 出来高{v}\")\nprint(f\"単純平均{simple:.2f} VWAP{vwap:.2f}\")\nprint(\"出来高が多い価格ほど重く平均する機関投資家の目安\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "シャープレシオでリスク当たりの収益を比べる",
    "code": "# シャープレシオでリスク当たりの収益を比べる\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nimport math\nstrategies={\"積極型\":[5,-4,8,-6,10,3],\"安定型\":[2,1,2,0,3,1]}\nfor name,returns in strategies.items():\n    mean=sum(returns)/len(returns)\n    sd=math.sqrt(sum((x-mean)**2 for x in returns)/len(returns))\n    print(f\"{name}: 平均{mean:.2f}% ばらつき{sd:.2f} シャープ比{mean/sd:.2f}\")\nprint(\"収益だけでなく揺れの大きさで割って比べる\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "最大ドローダウンで最悪の落ち込みを測る",
    "code": "prices=[100,110,105,120,90,95,80,100,115]\npeak=prices[0]; worst=0; worst_pair=None\nfor p in prices:\n    peak=max(peak,p)\n    dd=(peak-p)/peak*100\n    print(f\"価格{p} 直近ピーク{peak} 落ち込み{dd:.1f}%\")\n    if dd>worst: worst=dd; worst_pair=(peak,p)\nprint(f\"最大ドローダウン {worst:.1f}%（{worst_pair[0]}→{worst_pair[1]}）\")\nprint(\"途中で耐えられるかを見るリスク指標\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "バックテスト風に売買ルールを過去検証する",
    "code": "prices=[100,102,101,105,108,106,110,107,104,108,112,115]\ncash=100000; shares=0; trades=[]\nfor i in range(2,len(prices)):\n    ma=sum(prices[i-2:i+1])/3\n    if prices[i]>ma and shares==0:\n        shares=cash//prices[i]; cash-=shares*prices[i]\n        trades.append(f\"{i+1}日目 {prices[i]}で{shares}株購入\")\n    elif prices[i]<ma and shares>0:\n        cash+=shares*prices[i]; trades.append(f\"{i+1}日目 {prices[i]}で売却\")\n        shares=0\nfinal=cash+shares*prices[-1]\nfor t in trades: print(t)\nprint(f\"最終資産{final}円（開始100000円）\")\nprint(\"過去で良くても未来を保証しない。手数料等も未考慮\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "オッズを確率に直し控除率を見る",
    "code": "# オッズを確率に直し控除率を見る\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nodds={\"1番\":2.5,\"2番\":3.5,\"3番\":5.0,\"4番\":8.0,\"5番\":12.0}\ntotal=0\nfor name,o in odds.items():\n    implied=1/o; total+=implied\n    print(f\"{name} オッズ{o} →  implied確率 {implied*100:.1f}%\")\nprint(f\"合計{total*100:.1f}%（100%を超えた分が控除の目安）\")\nfor name,o in odds.items():\n    print(f\"{name} 正規化した確率 {(1/o)/total*100:.1f}%\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "ケリー基準で資金配分の上限を計算する",
    "code": "# ケリー基準で資金配分の上限を計算する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\n# 勝率p、オッズo（配当倍率）のとき最適配分率 f=(p*o-1)/(o-1)\ncases=[(0.5,2.5),(0.4,3.0),(0.3,3.0),(0.6,2.0)]\nfor p,o in cases:\n    f=(p*o-1)/(o-1)\n    print(f\"勝率{p*100:.0f}% オッズ{o} → 配分率{f*100:.1f}%\", \"（期待値マイナス＝見送り）\" if f<=0 else \"\")\nprint(\"勝率の見積もりが甘いと大きく賭け過ぎるので半分以下が無難\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "モンテカルロで競馬の着順分布を推定する",
    "code": "import random\nrandom.seed(42)\nhorses={\"A号\":90,\"B号\":85,\"C号\":80,\"D号\":75,\"E号\":70}  # 能力値（作例）\nwins={k:0 for k in horses}; trials=5000\nfor _ in range(trials):\n    # 能力が高いほど速いタイムが出やすいモデル\n    times={k:100-ability*0.2+random.gauss(0,2) for k,ability in horses.items()}\n    winner=min(times,key=times.get); wins[winner]+=1\nfor name,w in sorted(wins.items(),key=lambda kv:-kv[1]):\n    print(f\"{name}: 勝率{w/trials*100:.1f}%\")\nprint(\"乱数で何千回もレースを回すのがモンテカルロ法\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "Eloレーティングで対戦者の強さを更新する",
    "code": "ratings={\"選手A\":1500,\"選手B\":1500,\"選手C\":1500}\nmatches=[(\"選手A\",\"選手B\"),(\"選手A\",\"選手C\"),(\"選手B\",\"選手C\"),(\"選手C\",\"選手A\")]\nfor winner,loser in matches:\n    rw,rl=ratings[winner],ratings[loser]\n    expected=1/(1+10**((rl-rw)/400))\n    change=32*(1-expected)\n    ratings[winner]+=change; ratings[loser]-=change\n    print(f\"{winner}が{loser}に勝利 予想勝率{expected*100:.0f}% 変動±{change:.1f}\")\nfor name,r in sorted(ratings.items(),key=lambda kv:-kv[1]):\n    print(name,round(r))\nprint(\"格下が勝つほど大きく上がる仕組み\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "ソフトマックスで能力値を勝率に変換する",
    "code": "# ソフトマックスで能力値を勝率に変換する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nimport math\nabilities={\"1号艇\":2.0,\"2号艇\":1.5,\"3号艇\":1.0,\"4号艇\":0.5,\"5号艇\":0.2,\"6号艇\":0.0}\nexps={k:math.exp(v) for k,v in abilities.items()}\ntotal=sum(exps.values())\nfor name in abilities:\n    print(f\"{name} 能力{abilities[name]} 勝率{exps[name]/total*100:.1f}%\")\nprint(\"合計が100%になるよう指数で割り振る\")\nprint(\"能力差を大きく見るかは温度パラメータで調整する\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "ポアソン分布で得点数の確率を求める",
    "code": "import math\nlam=1.4  # 1試合平均得点（作例）\ndef poisson(k,lam):\n    return math.exp(-lam)*lam**k/math.factorial(k)\ntotal=0\nfor k in range(6):\n    p=poisson(k,lam); total+=p\n    print(f\"{k}点の確率 {p*100:.1f}% \"+\"#\"*int(p*100))\nprint(f\"5点以下で合計{total*100:.1f}%\")\nprint(\"平均だけから回数の分布が決まるのがポアソン分布\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "ベータ分布で選手の勝率をベイズ更新する",
    "code": "# 事前: α=2,β=2（五分五分に弱い自信）。勝ちでα+1、負けでβ+1\nalpha,beta=2,2\nresults=[\"勝\",\"勝\",\"負\",\"勝\",\"負\",\"勝\",\"勝\"]\nfor r in results:\n    if r==\"勝\": alpha+=1\n    else: beta+=1\n    mean=alpha/(alpha+beta)\n    print(f\"{r}の後 α={alpha} β={beta} 推定勝率{mean*100:.1f}%\")\nprint(\"試合数が少ないうちは事前の想定に引っ張られる\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "重回帰風スコアで競馬タイムを予測する",
    "code": "# 重回帰風スコアで競馬タイムを予測する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\n# 作例: タイム = 基礎 - 能力*0.05 + 馬場悪化*1.2 + 斤量差*0.3\nhorses=[(\"A号\",88,0,0),(\"B号\",82,0,2),(\"C号\",85,1,-1),(\"D号\",78,1,1)]\nfor name,ability,wet,weight in horses:\n    pred=100-ability*0.05+wet*1.2+weight*0.3\n    print(f\"{name} 能力{ability} 馬場{wet} 斤量差{weight} → 予測タイム{pred:.2f}秒\")\nprint(\"要因ごとの効き具合（係数）を過去データで決めるのが回帰\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "重み付けスコアで競輪の順位を予測する",
    "code": "riders=[(\"A選手\",90,80,70),(\"B選手\",85,88,75),(\"C選手\",78,82,90),(\"D選手\",88,75,65)]\n# (名前, 脚力, 位置取り, ライン連携) 作例\nweights=(0.5,0.3,0.2)\nscored=[]\nfor name,a,b,c in riders:\n    score=a*weights[0]+b*weights[1]+c*weights[2]\n    scored.append((score,name))\n    print(f\"{name}: {a}*{weights[0]}+{b}*{weights[1]}+{c}*{weights[2]}={score:.1f}\")\nprint(\"予測順位:\",[name for _,name in sorted(scored,reverse=True)])\nprint(\"重みの決め方で順位が変わる点がモデルの肝\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "マルコフ連鎖でレース展開の位置遷移を見る",
    "code": "# マルコフ連鎖でレース展開の位置遷移を見る\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\n# 状態: 先行/中団/後方。1区間ごとの遷移確率（作例）\ntrans={\"先行\":[0.7,0.25,0.05],\"中団\":[0.2,0.6,0.2],\"後方\":[0.05,0.35,0.6]}\nstates=[\"先行\",\"中団\",\"後方\"]\ndist=[0.0,1.0,0.0]  # 中団から開始\nfor step in range(5):\n    print(f\"区間{step}: \"+\" \".join(f\"{s}{p*100:.0f}%\" for s,p in zip(states,dist)))\n    dist=[sum(dist[i]*trans[states[i]][j] for i in range(3)) for j in range(3)]\nprint(\"現在の位置だけから次を決めるのがマルコフ性\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "ブートストラップで推定のばらつきを見る",
    "code": "import random\nrandom.seed(7)\nsample=[12,15,11,18,14,13,16,12,19,15]  # 過去の着順ポイント等（作例）\nmeans=[]\nfor _ in range(1000):\n    resample=[random.choice(sample) for _ in sample]\n    means.append(sum(resample)/len(resample))\nmeans.sort()\nprint(\"標本平均:\",sum(sample)/len(sample))\nprint(f\"95%区間: {means[25]:.1f} 〜 {means[974]:.1f}\")\nprint(\"手元のデータから復元抽出を繰り返し、推定の不確かさを見る\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "期待値で馬券の種類を比べる",
    "code": "# 期待値で馬券の種類を比べる\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\ntickets=[(\"単勝\",0.25,3.8),(\"複勝\",0.55,1.7),(\"馬連\",0.08,11.0),(\"三連単\",0.01,85.0)]\nfor name,p,odds in tickets:\n    ev=p*odds  # 100円買ったときの払戻期待値（円換算の倍率）\n    print(f\"{name}: 的中率{p*100:.0f}% オッズ{odds} 期待値{ev*100:.0f}円/100円\")\nprint(\"期待値100円未満は平均的には損。控除があるため通常は下回る\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "オッズと着順の相関を調べる",
    "code": "import math\nodds=[2.1,3.4,5.0,7.2,10.5,15.0]\nplaces=[1,3,2,5,4,6]\nmo=sum(odds)/len(odds); mp=sum(places)/len(places)\nnum=sum((a-mo)*(b-mp) for a,b in zip(odds,places))\nden=math.sqrt(sum((a-mo)**2 for a in odds)*sum((b-mp)**2 for b in places))\nprint(\"オッズ:\",odds)\nprint(\"着順  :\",places)\nprint(f\"相関係数 {num/den:.2f}（正ならオッズが高いほど着順も悪い傾向）\")\nprint(\"市場（オッズ）がどれだけ当たっているかの検証になる\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "指数平滑で株価の翌日を予測する",
    "code": "# 指数平滑で株価の翌日を予測する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nprices=[100,103,102,106,105,109,112,111,115]\nfor alpha in [0.2,0.5,0.8]:\n    smooth=prices[0]\n    for p in prices[1:]:\n        smooth=alpha*p+(1-alpha)*smooth\n    print(f\"alpha={alpha}: 翌日予測{smooth:.1f}\")\nprint(\"alphaが大きいほど直近の価格を信じる\")\nprint(\"直近価格そのもの（115）と比べてどうかも確認する\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   },
   {
    "name": "アンサンブルで複数モデルの予測を統合する",
    "code": "# アンサンブルで複数モデルの予測を統合する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nmodels={\"移動平均モデル\":0.42,\"回帰モデル\":0.38,\"Eloモデル\":0.47,\"市場オッズ\":0.40}\nvalues=list(models.values())\nmean=sum(values)/len(values)\nmedian=sorted(values)[len(values)//2]\nfor name,v in models.items():\n    print(f\"{name}: 勝率{v*100:.0f}%\")\nprint(f\"単純平均{mean*100:.1f}% 中央値{median*100:.0f}%\")\nprint(\"1つのモデルの外れを他でならすのがアンサンブル\")\nprint(\"※作例データ・参考例です。的中保証なし\")"
   }
  ]
 },
 "py50": {
  "label": "言葉と文章：文字解析",
  "items": [
   {
    "name": "文字数・行数・バイト数を詳しく数える",
    "code": "# 文字数・行数・バイト数を詳しく数える\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ntext=\"さくら咲く\\n春の風\\n\"\nprint(\"文字数:\",len(text))\nprint(\"空白と改行を除く:\",len(text.replace(\" \",\"\").replace(\"\\n\",\"\")))\nprint(\"行数:\",len(text.splitlines()))\nprint(\"UTF-8バイト数:\",len(text.encode(\"utf-8\")))\nprint(\"原稿用紙(400字)換算:\",round(len(text)/400,3),\"枚\")\n"
   },
   {
    "name": "漢字・かな・英数字の割合を調べる",
    "code": "# 漢字・かな・英数字の割合を調べる\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport unicodedata\ntext=\"東京のSakuraは2026年に咲く。カタカナも混ざる。\"\nkinds={\"漢字\":0,\"ひらがな\":0,\"カタカナ\":0,\"英数字\":0,\"その他\":0}\nfor c in text:\n    name=unicodedata.name(c,\"\")\n    if \"CJK\" in name: kinds[\"漢字\"]+=1\n    elif \"HIRAGANA\" in name: kinds[\"ひらがな\"]+=1\n    elif \"KATAKANA\" in name: kinds[\"カタカナ\"]+=1\n    elif c.isalnum(): kinds[\"英数字\"]+=1\n    else: kinds[\"その他\"]+=1\nfor k,v in kinds.items(): print(k,v,round(v/len(text)*100,1),\"%\")\n"
   },
   {
    "name": "分かち書きした単語の頻度を数える",
    "code": "# 分かち書きした単語の頻度を数える\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom collections import Counter\nwords=\"ねこ は さかな を たべる ねこ は ひなた で ねむる さかな は うみ で およぐ\".split()\ncounter=Counter(words)\nfor word,count in counter.most_common(5):\n    print(word,count,\"回\",\"#\"*count)\nprint(\"異なる単語数:\",len(counter))\n"
   },
   {
    "name": "文字の並び（バイグラム）の頻度を数える",
    "code": "# 文字の並び（バイグラム）の頻度を数える\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nfrom collections import Counter\ntext=\"さくらさくらはなざかり\"\nbigrams=[text[i:i+2] for i in range(len(text)-1)]\nfor gram,count in Counter(bigrams).most_common():\n    print(gram,count)\n"
   },
   {
    "name": "文字のエントロピーで偏りを測る",
    "code": "# 文字のエントロピーで偏りを測る\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport math\nfrom collections import Counter\ndef entropy(text):\n    n=len(text)\n    return -sum((c/n)*math.log2(c/n) for c in Counter(text).values())\nfor text in [\"ああああ\",\"あいうえお\",\"さくらさくら\"]:\n    print(text,\"エントロピー:\",round(entropy(text),3),\"bit\")\nprint(\"値が大きいほど文字の種類が均等に散らばっている\")\n"
   },
   {
    "name": "句点と記号で文に分割する",
    "code": "# 句点と記号で文に分割する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nimport re\ntext=\"今日は晴れた。明日は雨だろうか？楽しみだ！次の文\"\nsentences=[s for s in re.split(r\"(?<=[。！？])\",text) if s]\nfor i,s in enumerate(sentences,1): print(i,s)\nprint(\"文の数:\",len(sentences))\n"
   },
   {
    "name": "文章から数値と日付を取り出す",
    "code": "# 文章から数値と日付を取り出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nimport re\ntext=\"2026年12月16日に気温は12.5度、参加者は30人でした。\"\nprint(\"日付:\",re.findall(r\"\\d{4}年\\d{1,2}月\\d{1,2}日\",text))\nprint(\"数値:\",re.findall(r\"\\d+(?:\\.\\d+)?\",text))\nprint(\"人数:\",re.search(r\"(\\d+)人\",text).group(1))\n"
   },
   {
    "name": "引用符の中の言葉だけを取り出す",
    "code": "# 引用符の中の言葉だけを取り出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nimport re\ntext=\"彼は「明日行く」と言い、彼女は「私も行く」と答えた。\"\nquotes=re.findall(r\"「([^」]+)」\",text)\nfor q in quotes: print(\"引用:\",q)\nprint(\"引用の数:\",len(quotes))\n"
   },
   {
    "name": "カタカナの連続を専門用語候補として抽出する",
    "code": "# カタカナの連続を専門用語候補として抽出する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport re\nfrom collections import Counter\ntext=\"コンピュータとプログラム、データとコンピュータの話。AIも登場。\"\nterms=re.findall(r\"[ァ-ヶー]{2,}\",text)\nfor term,count in Counter(terms).most_common():\n    print(term,count,\"回\")\n"
   },
   {
    "name": "一文の長さと読点から読みやすさを推定する",
    "code": "# 一文の長さと読点から読みやすさを推定する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ntext=\"短い文。少し長めの文で、読点も入れて、説明を続けます。最後の文。\"\nsentences=[s for s in text.split(\"。\") if s]\navg=sum(len(s) for s in sentences)/len(sentences)\ncommas=text.count(\"、\")\nprint(\"平均の文の長さ:\",round(avg,1),\"文字\")\nprint(\"読点の数:\",commas)\nprint(\"目安:\",\"読みやすい\" if avg<=30 else \"文を分けるとよい\")\n"
   },
   {
    "name": "語彙の豊かさ（TTR）を計算する",
    "code": "# 語彙の豊かさ（TTR）を計算する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nwords=\"ねこ は さかな を たべる ねこ は ねむる いぬ は はしる\".split()\nttr=len(set(words))/len(words)\nprint(\"総単語数:\",len(words),\"異なる単語:\",len(set(words)))\nprint(\"TTR:\",round(ttr,3))\nprint(\"1に近いほど同じ語の繰り返しが少ない\")\n"
   },
   {
    "name": "一度だけ現れる語（ハパックス）を探す",
    "code": "# 一度だけ現れる語（ハパックス）を探す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom collections import Counter\nwords=\"あめ かぜ あめ ゆき かぜ そら あめ うみ\".split()\ncounter=Counter(words)\nonce=[w for w,c in counter.items() if c==1]\nprint(\"一度だけの語:\",once)\nprint(\"頻度表:\",dict(counter))\n"
   },
   {
    "name": "同じ文に出る語の共起ペアを数える",
    "code": "# 同じ文に出る語の共起ペアを数える\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom collections import Counter\nfrom itertools import combinations\nsentences=[[\"ねこ\",\"さかな\"],[\"ねこ\",\"ひなた\"],[\"いぬ\",\"さかな\"],[\"ねこ\",\"さかな\"]]\ncounter=Counter()\nfor s in sentences:\n    for pair in combinations(sorted(set(s)),2): counter[pair]+=1\nfor pair,count in counter.most_common(): print(pair,count,\"回\")\n"
   },
   {
    "name": "ジャッカード係数で二つの文章の似具合を測る",
    "code": "# ジャッカード係数で二つの文章の似具合を測る\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\na=set(\"ねこ さかな ひなた うみ\".split())\nb=set(\"ねこ さかな やま かわ\".split())\njaccard=len(a&b)/len(a|b)\nprint(\"共通:\",a&b)\nprint(\"ジャッカード係数:\",round(jaccard,3))\n"
   },
   {
    "name": "コサイン類似度で単語頻度ベクトルを比べる",
    "code": "# コサイン類似度で単語頻度ベクトルを比べる\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport math\nfrom collections import Counter\na=Counter(\"ねこ ねこ さかな\".split()); b=Counter(\"ねこ さかな さかな\".split())\nkeys=set(a)|set(b)\ndot=sum(a[k]*b[k] for k in keys)\nnorm=math.sqrt(sum(v*v for v in a.values()))*math.sqrt(sum(v*v for v in b.values()))\nprint(\"内積:\",dot,\"コサイン類似度:\",round(dot/norm,3))\n"
   },
   {
    "name": "TF-IDF風に文書らしいキーワードを抽出する",
    "code": "# TF-IDF風に文書らしいキーワードを抽出する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport math\nfrom collections import Counter\ndocs=[[\"ねこ\",\"さかな\",\"ねこ\"],[\"いぬ\",\"さんぽ\"],[\"ねこ\",\"ひなた\"]]\ndf=Counter()\nfor d in docs: df.update(set(d))\ntarget=Counter(docs[0])\nscores={w:(c/len(docs[0]))*math.log(len(docs)/df[w]) for w,c in target.items()}\nfor w,s in sorted(scores.items(),key=lambda x:-x[1]): print(w,round(s,3))\n"
   },
   {
    "name": "頻出語スコアで重要文を抜き出す要約風処理",
    "code": "# 頻出語スコアで重要文を抜き出す要約風処理\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom collections import Counter\nsentences=[\"ねこはさかなを食べる\",\"今日は晴れている\",\"ねこはひなたでさかなを待つ\",\"山は高い\"]\nwords=Counter(\"\".join(sentences))\ndef score(s): return sum(words[c] for c in set(s))/max(len(s),1)\nranked=sorted(sentences,key=score,reverse=True)\nprint(\"要約候補:\")\nfor s in ranked[:2]: print(\"・\",s,round(score(s),2))\n"
   },
   {
    "name": "感情語辞書で文章の雰囲気をスコア化する",
    "code": "# 感情語辞書で文章の雰囲気をスコア化する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nlexicon={\"嬉しい\":2,\"楽しい\":2,\"素晴らしい\":3,\"悲しい\":-2,\"つらい\":-2,\"失敗\":-1}\ntext=\"今日は嬉しい出来事があり、楽しい一日だった。少し失敗もあった。\"\nscore=sum(v*text.count(k) for k,v in lexicon.items())\nprint(\"スコア:\",score)\nprint(\"雰囲気:\",\"前向き\" if score>0 else \"後ろ向き\" if score<0 else \"中立\")\nprint(\"見つけた語:\",[k for k in lexicon if k in text])\n"
   },
   {
    "name": "重複した行を見つけて順序を保って除く",
    "code": "# 重複した行を見つけて順序を保って除く\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nlines=[\"りんご\",\"みかん\",\"りんご\",\"ぶどう\",\"みかん\",\"もも\"]\nseen=set(); unique=[]; dup=[]\nfor line in lines:\n    if line in seen: dup.append(line)\n    else: seen.add(line); unique.append(line)\nprint(\"重複なし:\",unique)\nprint(\"重複していた行:\",dup)\n"
   },
   {
    "name": "行の長さの分布をヒストグラムで表示する",
    "code": "# 行の長さの分布をヒストグラムで表示する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nlines=[\"短い\",\"少し長めの行です\",\"中くらいの行\",\"とてもとても長い行がここにあります\",\"短\"]\nbuckets={}\nfor line in lines:\n    key=len(line)//5*5\n    buckets[key]=buckets.get(key,0)+1\nfor key in sorted(buckets):\n    print(str(key)+\"-\"+str(key+4)+\"文字\",\"#\"*buckets[key],buckets[key])\n"
   },
   {
    "name": "最も長い文と最も短い文を探す",
    "code": "# 最も長い文と最も短い文を探す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\n# 変換・生成・判定の前後を見比べると仕組みが分かりやすくなります。\nsentences=[\"短い文\",\"これは少し長めの文です\",\"一番長いのはこの文で、説明がたくさん入っています\",\"中くらい\"]\nprint(\"最長:\",max(sentences,key=len),len(max(sentences,key=len)))\nprint(\"最短:\",min(sentences,key=len),len(min(sentences,key=len)))\nprint(\"平均:\",round(sum(map(len,sentences))/len(sentences),1))\n"
   },
   {
    "name": "段落ごとに主題語の候補を出す",
    "code": "# 段落ごとに主題語の候補を出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nfrom collections import Counter\nparagraphs=[\"ねこ さかな ねこ ひなた\",\"やま かわ やま そら\",\"うみ さかな うみ なみ\"]\nfor i,p in enumerate(paragraphs,1):\n    top=Counter(p.split()).most_common(1)[0]\n    print(i,\"段落目の主題候補:\",top[0],top[1],\"回\")\n"
   },
   {
    "name": "助詞などのストップワードを除いてキーワードを出す",
    "code": "# 助詞などのストップワードを除いてキーワードを出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nfrom collections import Counter\nwords=\"ねこ は さかな を たべる ねこ が ひなた で ねむる\".split()\nstop={\"は\",\"を\",\"が\",\"で\",\"に\",\"の\",\"と\"}\nkeywords=[w for w in words if w not in stop]\nfor w,c in Counter(keywords).most_common(): print(w,c)\n"
   },
   {
    "name": "疑問文・感嘆文・平叙文を分類して数える",
    "code": "# 疑問文・感嘆文・平叙文を分類して数える\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nsentences=[\"今日は晴れた。\",\"明日は雨ですか？\",\"やった！\",\"本当ですか？\"]\nkinds={\"疑問\":0,\"感嘆\":0,\"平叙\":0}\nfor s in sentences:\n    if s.endswith(\"？\"): kinds[\"疑問\"]+=1\n    elif s.endswith(\"！\"): kinds[\"感嘆\"]+=1\n    else: kinds[\"平叙\"]+=1\n    print(s)\nprint(kinds)\n"
   },
   {
    "name": "連続する繰り返し表現を検出する",
    "code": "# 連続する繰り返し表現を検出する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nimport re\ntext=\"ももももも、さくらさくら、ねこねこ\"\nfor m in re.finditer(r\"(.{1,3})\\1+\",text):\n    print(\"繰り返し:\",m.group(0),\"単位:\",m.group(1))\nprint(\"検出数:\",len(re.findall(r\"(.{1,3})\\1+\",text)))\n"
   }
  ]
 },
 "py51": {
  "label": "言葉と文章：暗号と変換",
  "items": [
   {
    "name": "全角英数字と記号を半角に変換する",
    "code": "# 全角英数字と記号を半角に変換する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ntext=\"ＡＢＣ１２３　！？：\"\nout=\"\"\nfor c in text:\n    if c==\"　\": out+=\" \"\n    elif \"！\"<=c<=\"～\": out+=chr(ord(c)-0xFEE0)\n    else: out+=c\nprint(\"変換前:\",text)\nprint(\"変換後:\",out)\n"
   },
   {
    "name": "半角カタカナを全角に正規化する",
    "code": "# 半角カタカナを全角に正規化する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport unicodedata\ntext=\"ｻｸﾗとｶﾀｶﾅ、ＡＢＣ１２３\"\nnormalized=unicodedata.normalize(\"NFKC\",text)\nprint(\"変換前:\",text)\nprint(\"NFKC後:\",normalized)\nprint(\"文字数:\",len(text),\"->\",len(normalized))\n"
   },
   {
    "name": "改行コードと連続する空行を整える",
    "code": "# 改行コードと連続する空行を整える\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ntext=\"一行目\\r\\n\\r\\n\\r\\n\\r\\n二行目  \\r\\n三行目\"\nlines=[line.rstrip() for line in text.replace(\"\\r\\n\",\"\\n\").split(\"\\n\")]\nout=[]; blank=False\nfor line in lines:\n    if line==\"\":\n        if blank: continue\n        blank=True\n    else: blank=False\n    out.append(line)\nprint(repr(\"\\n\".join(out)))\nprint(\"\\n\".join(out))\n"
   },
   {
    "name": "CSVのカンマと引用符を正しく逃がして読み戻す",
    "code": "# CSVのカンマと引用符を正しく逃がして読み戻す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport csv, io\nrows=[[\"名前\",\"メモ\"],[\"さくら\",\"甘い, おいしい\"],[\"かい\",'彼は\"行く\"と言った']]\nbuf=io.StringIO(); csv.writer(buf).writerows(rows)\ntext=buf.getvalue()\nprint(text)\nprint(\"読み戻し:\",list(csv.reader(io.StringIO(text))))\n"
   },
   {
    "name": "表データをMarkdown表に整形する",
    "code": "# 表データをMarkdown表に整形する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nrows=[[\"品名\",\"価格\",\"在庫\"],[\"りんご\",\"150\",\"12\"],[\"みかん\",\"100\",\"30\"]]\nwidths=[max(len(r[i]) for r in rows) for i in range(3)]\ndef fmt(r): return \"| \"+\" | \".join(c.ljust(widths[i]) for i,c in enumerate(r))+\" |\"\nprint(fmt(rows[0]))\nprint(\"| \"+\" | \".join(\"-\"*w for w in widths)+\" |\")\nfor r in rows[1:]: print(fmt(r))\n"
   },
   {
    "name": "JSON文字列としてエスケープし復元する",
    "code": "# JSON文字列としてエスケープし復元する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport json\ndata={\"名前\":\"さくら\",\"メモ\":\"改行\\nと\\\"引用符\\\"\"}\nescaped=json.dumps(data,ensure_ascii=False)\nascii_only=json.dumps(data,ensure_ascii=True)\nprint(\"そのまま:\",escaped)\nprint(\"ASCIIのみ:\",ascii_only)\nprint(\"復元:\",json.loads(ascii_only))\n"
   },
   {
    "name": "HTML特殊文字をエスケープし復元する",
    "code": "# HTML特殊文字をエスケープし復元する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport html\ntext='<script>alert(\"x\")</script> & さくら'\nescaped=html.escape(text)\nprint(\"変換前:\",text)\nprint(\"変換後:\",escaped)\nprint(\"復元:\",html.unescape(escaped))\n"
   },
   {
    "name": "URLクエリを組み立ててエンコードする",
    "code": "# URLクエリを組み立ててエンコードする\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom urllib.parse import urlencode, parse_qs, quote\nparams={\"q\":\"さくら 花\",\"page\":2,\"lang\":\"ja\"}\nquery=urlencode(params)\nprint(\"クエリ:\",query)\nprint(\"URL: https://example.jp/search?\"+query)\nprint(\"分解:\",parse_qs(query))\nprint(\"パス部分:\",quote(\"桜 の写真.jpg\"))\n"
   },
   {
    "name": "日付表記を変換して曜日を付ける",
    "code": "# 日付表記を変換して曜日を付ける\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom datetime import date\nd=date(2026,12,16)\nweekdays=\"月火水木金土日\"\nprint(d.strftime(\"%Y/%m/%d\"))\nprint(str(d.year)+\"年\"+str(d.month)+\"月\"+str(d.day)+\"日（\"+weekdays[d.weekday()]+\"）\")\nprint(\"ISO形式:\",d.isoformat(),\"年内の何日目:\",d.timetuple().tm_yday)\n"
   },
   {
    "name": "西暦を令和の年数に換算する",
    "code": "# 西暦を令和の年数に換算する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef reiwa(year,month,day):\n    if (year,month,day)<(2019,5,1): return \"令和より前\"\n    n=year-2018\n    return \"令和元年\" if n==1 else \"令和\"+str(n)+\"年\"\nfor ymd in [(2019,5,1),(2026,12,16),(2019,4,30)]:\n    print(ymd,reiwa(*ymd))\n"
   },
   {
    "name": "24時間表記を午前午後にし所要時間を計算する",
    "code": "# 24時間表記を午前午後にし所要時間を計算する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef to12(h,m):\n    label=\"午前\" if h<12 else \"午後\"\n    return label+str(h%12 or 12)+\"時\"+str(m).zfill(2)+\"分\"\nstart=9*60+30; end=17*60+45\nprint(\"開始:\",to12(9,30),\"終了:\",to12(17,45))\ndiff=end-start\nprint(\"所要時間:\",diff//60,\"時間\",diff%60,\"分\")\n"
   },
   {
    "name": "バイト数と長さを読みやすい単位表記にする",
    "code": "# バイト数と長さを読みやすい単位表記にする\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef human(n,units):\n    value=float(n)\n    for unit in units:\n        if abs(value)<1000: return str(round(value,1))+unit\n        value/=1000\n    return str(round(value,1))+units[-1]\nprint(human(1536000,[\"B\",\"KB\",\"MB\",\"GB\"]))\nprint(human(2500,[\"m\",\"km\"]))\nprint(human(0.75,[\"kg\"]))\nprint(\"1500g =\",1500/1000,\"kg\")\n"
   },
   {
    "name": "数値にカンマと通貨・小数桁の書式を付ける",
    "code": "# 数値にカンマと通貨・小数桁の書式を付ける\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\namount=1234567.891\nprint(\"カンマ区切り:\",format(amount,\",.2f\"))\nprint(\"金額風: ¥\"+format(round(amount),\",\"))\nprint(\"割合:\",format(0.856,\".1%\"))\nprint(\"ゼロ埋め:\",format(42,\"05d\"))\n"
   },
   {
    "name": "整数を漢数字の表記に変換する",
    "code": "# 整数を漢数字の表記に変換する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndigits=\"零一二三四五六七八九\"\ndef kanji(n):\n    if n==0: return \"零\"\n    units=[(10000,\"万\"),(1000,\"千\"),(100,\"百\"),(10,\"十\")]\n    out=\"\"\n    for value,unit in units:\n        q,n=divmod(n,value)\n        if q: out+=(digits[q] if q>1 or value==10000 else \"\")+unit\n    if n: out+=digits[n]\n    return out\nfor n in [0,10,123,2026,12345]:\n    print(n,kanji(n))\n"
   },
   {
    "name": "郵便番号と電話番号にハイフンを入れて検証する",
    "code": "# 郵便番号と電話番号にハイフンを入れて検証する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nimport re\npostal=\"1000001\"; phone=\"09012345678\"\nprint(\"郵便番号:\",postal[:3]+\"-\"+postal[3:] if re.fullmatch(r\"\\d{7}\",postal) else \"不正\")\nprint(\"電話番号:\",phone[:3]+\"-\"+phone[3:7]+\"-\"+phone[7:] if re.fullmatch(r\"0\\d{10}\",phone) else \"不正\")\nprint(\"数字だけに直す:\",re.sub(r\"\\D\",\"\",\"03-1234-5678\"))\n"
   },
   {
    "name": "英字と数字をモールス符号に変換する",
    "code": "# 英字と数字をモールス符号に変換する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ntable={\"A\":\".-\",\"B\":\"-...\",\"C\":\"-.-.\",\"E\":\".\",\"H\":\"....\",\"L\":\".-..\",\"O\":\"---\",\"S\":\"...\",\"1\":\".----\",\"2\":\"..---\"}\ntext=\"SOS HELLO 12\"\ncodes=[]\nfor c in text.upper():\n    codes.append(\"/\" if c==\" \" else table.get(c,\"?\"))\nprint(text)\nprint(\" \".join(codes))\n"
   },
   {
    "name": "モールス符号を英字に復号する",
    "code": "# モールス符号を英字に復号する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ntable={\".-\":\"A\",\"-...\":\"B\",\"-.-.\":\"C\",\".\":\"E\",\"....\":\"H\",\".-..\":\"L\",\"---\":\"O\",\"...\":\"S\"}\ncode=\"... --- ... / .... . .-.. .-.. ---\"\nwords=code.split(\" / \")\ndecoded=\" \".join(\"\".join(table.get(c,\"?\") for c in w.split()) for w in words)\nprint(code)\nprint(decoded)\n"
   },
   {
    "name": "シーザー暗号で英字をずらして暗号化する",
    "code": "# シーザー暗号で英字をずらして暗号化する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef caesar(text,shift):\n    out=\"\"\n    for c in text:\n        if \"a\"<=c<=\"z\": out+=chr((ord(c)-97+shift)%26+97)\n        elif \"A\"<=c<=\"Z\": out+=chr((ord(c)-65+shift)%26+65)\n        else: out+=c\n    return out\nsecret=caesar(\"Hello, Sakura!\",3)\nprint(\"暗号文:\",secret)\nprint(\"復号:\",caesar(secret,-3))\n"
   },
   {
    "name": "シーザー暗号を総当たりして候補を採点する",
    "code": "# シーザー暗号を総当たりして候補を採点する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nsecret=\"khoor zruog\"\ncommon=set(\"etaoinshrdl\")\nfor shift in range(26):\n    plain=\"\".join(chr((ord(c)-97-shift)%26+97) if c.islower() else c for c in secret)\n    score=sum(c in common for c in plain)\n    if score>=6: print(\"ずれ\",shift,plain,\"スコア\",score)\n"
   },
   {
    "name": "鍵語を使うヴィジュネル暗号で暗号化する",
    "code": "# 鍵語を使うヴィジュネル暗号で暗号化する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef vigenere(text,key,sign=1):\n    out=\"\"; ki=0\n    for c in text.lower():\n        if c.isalpha():\n            shift=ord(key[ki%len(key)])-97; ki+=1\n            out+=chr((ord(c)-97+sign*shift)%26+97)\n        else: out+=c\n    return out\nsecret=vigenere(\"attack at dawn\",\"lemon\")\nprint(\"暗号文:\",secret)\nprint(\"復号:\",vigenere(secret,\"lemon\",-1))\n"
   },
   {
    "name": "XOR暗号を16進数で表して復号する",
    "code": "# XOR暗号を16進数で表して復号する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ntext=\"sakura\"; key=0x5A\ncipher=bytes(b^key for b in text.encode())\nprint(\"平文:\",text)\nprint(\"暗号(16進):\",cipher.hex())\nplain=bytes(b^key for b in cipher).decode()\nprint(\"復号:\",plain)\n"
   },
   {
    "name": "Base64で文字列を変換して戻す",
    "code": "# Base64で文字列を変換して戻す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport base64\ntext=\"さくらの花\"\nencoded=base64.b64encode(text.encode(\"utf-8\")).decode()\nprint(\"原文:\",text)\nprint(\"Base64:\",encoded)\nprint(\"復元:\",base64.b64decode(encoded).decode(\"utf-8\"))\n"
   },
   {
    "name": "置換表による換字式暗号で暗号化する",
    "code": "# 置換表による換字式暗号で暗号化する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random, string\nletters=string.ascii_lowercase\nshuffled=list(letters); random.Random(42).shuffle(shuffled)\ntable=str.maketrans(letters,\"\".join(shuffled))\nback=str.maketrans(\"\".join(shuffled),letters)\nsecret=\"hello sakura\".translate(table)\nprint(\"置換表:\",\"\".join(shuffled))\nprint(\"暗号文:\",secret,\"復号:\",secret.translate(back))\n"
   },
   {
    "name": "繰り返しを数えるランレングス圧縮をする",
    "code": "# 繰り返しを数えるランレングス圧縮をする\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ntext=\"aaabbbbcddddd\"\npairs=[]; count=1\nfor a,b in zip(text,text[1:]+ \" \"):\n    if a==b: count+=1\n    else: pairs.append((a,count)); count=1\ncompressed=\"\".join(c+str(n) for c,n in pairs)\nprint(text,\"->\",compressed)\nprint(\"復元:\",\"\".join(c*n for c,n in pairs))\nprint(\"長さ:\",len(text),\"->\",len(compressed))\n"
   },
   {
    "name": "ひらがなをローマ字表記に変換する",
    "code": "# ひらがなをローマ字表記に変換する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\n# 変換・生成・判定の前後を見比べると仕組みが分かりやすくなります。\ntable={\"さ\":\"sa\",\"く\":\"ku\",\"ら\":\"ra\",\"と\":\"to\",\"う\":\"u\",\"き\":\"ki\",\"ょ\":\"yo\",\"ね\":\"ne\",\"こ\":\"ko\",\"や\":\"ya\",\"ま\":\"ma\",\"は\":\"ha\",\"な\":\"na\"}\nfor word in [\"さくら\",\"ねこ\",\"やま\",\"はな\"]:\n    print(word,\"->\",\"\".join(table.get(c,c) for c in word))\nprint(\"※簡易表。拗音などは表の追加で対応する\")\n"
   }
  ]
 },
 "py52": {
  "label": "言葉と文章：HTML抽出",
  "items": [
   {
    "name": "HTMLから見出しを階層付きで抽出する",
    "code": "# HTMLから見出しを階層付きで抽出する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 注意: 実アクセスする場合は、対象サイトの利用規約とrobots.txtを必ず確認してください。\n# アクセス間隔を十分に空け、大量アクセスや短時間の連続取得はしないでください。\n# 既定では内蔵サンプルHTMLだけを解析し、ネットワークには接続しません。\nTARGET_URL=\"\"  # ユーザーが対象URLを入れる変数（既定では未使用）\n\nfrom html.parser import HTMLParser\nhtml_text=\"<h1>大きな題</h1><p>本文</p><h2>節の題</h2><h3>小見出し</h3>\"\nclass P(HTMLParser):\n    def __init__(self):\n        super().__init__(); self.tag=None; self.items=[]\n    def handle_starttag(self,tag,attrs):\n        if tag in (\"h1\",\"h2\",\"h3\"): self.tag=tag\n    def handle_data(self,data):\n        if self.tag and data.strip(): self.items.append((self.tag,data.strip()))\n    def handle_endtag(self,tag):\n        if tag==self.tag: self.tag=None\np=P(); p.feed(html_text)\nfor tag,text in p.items: print(tag,\"#\"*int(tag[1]),text)\n"
   },
   {
    "name": "HTMLからリンクを取り出し相対URLを絶対URLにする",
    "code": "# HTMLからリンクを取り出し相対URLを絶対URLにする\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 注意: 実アクセスする場合は、対象サイトの利用規約とrobots.txtを必ず確認してください。\n# アクセス間隔を十分に空け、大量アクセスや短時間の連続取得はしないでください。\n# 既定では内蔵サンプルHTMLだけを解析し、ネットワークには接続しません。\nTARGET_URL=\"\"  # ユーザーが対象URLを入れる変数（既定では未使用）\n\nfrom html.parser import HTMLParser\nfrom urllib.parse import urljoin\nhtml_text='<a href=\"/about\">会社概要</a><a href=\"news.html\">お知らせ</a><a href=\"https://example.jp/x\">外部</a>'\nclass P(HTMLParser):\n    def __init__(self):\n        super().__init__(); self.href=None; self.links=[]\n    def handle_starttag(self,tag,attrs):\n        if tag==\"a\": self.href=dict(attrs).get(\"href\",\"\")\n    def handle_data(self,data):\n        if self.href is not None and data.strip(): self.links.append((data.strip(),self.href))\n    def handle_endtag(self,tag):\n        if tag==\"a\": self.href=None\np=P(); p.feed(html_text)\nfor text,href in p.links: print(text,urljoin(\"https://example.jp/dir/\",href))\n"
   },
   {
    "name": "HTMLの表を行と列のリストに変換する",
    "code": "# HTMLの表を行と列のリストに変換する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 注意: 実アクセスする場合は、対象サイトの利用規約とrobots.txtを必ず確認してください。\n# アクセス間隔を十分に空け、大量アクセスや短時間の連続取得はしないでください。\n# 既定では内蔵サンプルHTMLだけを解析し、ネットワークには接続しません。\nTARGET_URL=\"\"  # ユーザーが対象URLを入れる変数（既定では未使用）\n\nfrom html.parser import HTMLParser\nhtml_text=\"<table><tr><th>品名</th><th>価格</th></tr><tr><td>りんご</td><td>150</td></tr><tr><td>みかん</td><td>100</td></tr></table>\"\nclass P(HTMLParser):\n    def __init__(self):\n        super().__init__(); self.rows=[]; self.row=None; self.cell=None\n    def handle_starttag(self,tag,attrs):\n        if tag==\"tr\": self.row=[]\n        if tag in (\"th\",\"td\"): self.cell=\"\"\n    def handle_data(self,data):\n        if self.cell is not None: self.cell+=data\n    def handle_endtag(self,tag):\n        if tag in (\"th\",\"td\"): self.row.append(self.cell.strip()); self.cell=None\n        if tag==\"tr\": self.rows.append(self.row)\np=P(); p.feed(html_text)\nfor row in p.rows: print(row)\nprint(\"CSV風:\",[\",\".join(r) for r in p.rows])\n"
   },
   {
    "name": "HTML本文から価格を取り出して合計する",
    "code": "# HTML本文から価格を取り出して合計する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 注意: 実アクセスする場合は、対象サイトの利用規約とrobots.txtを必ず確認してください。\n# アクセス間隔を十分に空け、大量アクセスや短時間の連続取得はしないでください。\n# 既定では内蔵サンプルHTMLだけを解析し、ネットワークには接続しません。\nTARGET_URL=\"\"  # ユーザーが対象URLを入れる変数（既定では未使用）\n\nimport re\nhtml_text=\"<p>りんご ¥150</p><p>みかん 100円</p><p>ぶどう ¥1,200</p>\"\nprices=[]\nfor m in re.finditer(r\"[¥￥]([0-9,]+)|([0-9,]+)円\",html_text):\n    value=(m.group(1) or m.group(2)).replace(\",\",\"\")\n    prices.append(int(value))\nprint(\"価格一覧:\",prices)\nprint(\"合計:\",sum(prices),\"円\",\"平均:\",round(sum(prices)/len(prices),1),\"円\")\n"
   },
   {
    "name": "HTMLから日付とtime要素を取り出す",
    "code": "# HTMLから日付とtime要素を取り出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 注意: 実アクセスする場合は、対象サイトの利用規約とrobots.txtを必ず確認してください。\n# アクセス間隔を十分に空け、大量アクセスや短時間の連続取得はしないでください。\n# 既定では内蔵サンプルHTMLだけを解析し、ネットワークには接続しません。\nTARGET_URL=\"\"  # ユーザーが対象URLを入れる変数（既定では未使用）\n\nimport re\nfrom html.parser import HTMLParser\nhtml_text='<time datetime=\"2026-12-16\">12月16日</time><p>次回は2027年1月5日です</p>'\nclass P(HTMLParser):\n    def __init__(self):\n        super().__init__(); self.times=[]\n    def handle_starttag(self,tag,attrs):\n        if tag==\"time\": self.times.append(dict(attrs).get(\"datetime\",\"\"))\np=P(); p.feed(html_text)\nprint(\"time要素のdatetime:\",p.times)\nprint(\"本文中の日付:\",re.findall(r\"\\d{4}年\\d{1,2}月\\d{1,2}日\",html_text))\n"
   },
   {
    "name": "HTMLのメタ情報（descriptionとOGP）を取り出す",
    "code": "# HTMLのメタ情報（descriptionとOGP）を取り出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 注意: 実アクセスする場合は、対象サイトの利用規約とrobots.txtを必ず確認してください。\n# アクセス間隔を十分に空け、大量アクセスや短時間の連続取得はしないでください。\n# 既定では内蔵サンプルHTMLだけを解析し、ネットワークには接続しません。\nTARGET_URL=\"\"  # ユーザーが対象URLを入れる変数（既定では未使用）\n\nfrom html.parser import HTMLParser\nhtml_text='<meta name=\"description\" content=\"桜の紹介ページ\"><meta property=\"og:title\" content=\"桜特集\"><meta property=\"og:image\" content=\"sakura.jpg\">'\nclass P(HTMLParser):\n    def __init__(self):\n        super().__init__(); self.meta={}\n    def handle_starttag(self,tag,attrs):\n        if tag==\"meta\":\n            a=dict(attrs); key=a.get(\"name\") or a.get(\"property\")\n            if key: self.meta[key]=a.get(\"content\",\"\")\np=P(); p.feed(html_text)\nfor k,v in p.meta.items(): print(k,\":\",v)\n"
   },
   {
    "name": "HTMLから画像のsrcとaltを取り出しaltなしを探す",
    "code": "# HTMLから画像のsrcとaltを取り出しaltなしを探す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 注意: 実アクセスする場合は、対象サイトの利用規約とrobots.txtを必ず確認してください。\n# アクセス間隔を十分に空け、大量アクセスや短時間の連続取得はしないでください。\n# 既定では内蔵サンプルHTMLだけを解析し、ネットワークには接続しません。\nTARGET_URL=\"\"  # ユーザーが対象URLを入れる変数（既定では未使用）\n\nfrom html.parser import HTMLParser\nhtml_text='<img src=\"sakura.jpg\" alt=\"桜の花\"><img src=\"umi.jpg\"><img src=\"yama.jpg\" alt=\"山の景色\">'\nclass P(HTMLParser):\n    def __init__(self):\n        super().__init__(); self.images=[]\n    def handle_starttag(self,tag,attrs):\n        if tag==\"img\":\n            a=dict(attrs); self.images.append((a.get(\"src\",\"\"),a.get(\"alt\",\"\")))\np=P(); p.feed(html_text)\nfor src,alt in p.images: print(src,\"alt:\",alt if alt else \"（なし）\")\nprint(\"altがない画像:\",[s for s,a in p.images if not a])\n"
   },
   {
    "name": "HTMLの箇条書きリストを項目ごとに取り出す",
    "code": "# HTMLの箇条書きリストを項目ごとに取り出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 注意: 実アクセスする場合は、対象サイトの利用規約とrobots.txtを必ず確認してください。\n# アクセス間隔を十分に空け、大量アクセスや短時間の連続取得はしないでください。\n# 既定では内蔵サンプルHTMLだけを解析し、ネットワークには接続しません。\nTARGET_URL=\"\"  # ユーザーが対象URLを入れる変数（既定では未使用）\n\nfrom html.parser import HTMLParser\nhtml_text=\"<ul><li>りんご</li><li>みかん</li></ul><ol><li>第一</li><li>第二</li></ol>\"\nclass P(HTMLParser):\n    def __init__(self):\n        super().__init__(); self.items=[]; self.in_li=False; self.buf=\"\"\n    def handle_starttag(self,tag,attrs):\n        if tag==\"li\": self.in_li=True; self.buf=\"\"\n    def handle_data(self,data):\n        if self.in_li: self.buf+=data\n    def handle_endtag(self,tag):\n        if tag==\"li\": self.items.append(self.buf.strip()); self.in_li=False\np=P(); p.feed(html_text)\nfor i,item in enumerate(p.items,1): print(i,item)\n"
   },
   {
    "name": "class名を指定してHTML要素の文字を取り出す",
    "code": "# class名を指定してHTML要素の文字を取り出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 注意: 実アクセスする場合は、対象サイトの利用規約とrobots.txtを必ず確認してください。\n# アクセス間隔を十分に空け、大量アクセスや短時間の連続取得はしないでください。\n# 既定では内蔵サンプルHTMLだけを解析し、ネットワークには接続しません。\nTARGET_URL=\"\"  # ユーザーが対象URLを入れる変数（既定では未使用）\n\nfrom html.parser import HTMLParser\nhtml_text='<div class=\"price\">150円</div><div class=\"name\">りんご</div><span class=\"price big\">200円</span>'\nclass P(HTMLParser):\n    def __init__(self,target):\n        super().__init__(); self.target=target; self.depth=0; self.results=[]; self.buf=\"\"\n    def handle_starttag(self,tag,attrs):\n        classes=dict(attrs).get(\"class\",\"\").split()\n        if self.depth>0: self.depth+=1\n        elif self.target in classes: self.depth=1; self.buf=\"\"\n    def handle_data(self,data):\n        if self.depth>0: self.buf+=data\n    def handle_endtag(self,tag):\n        if self.depth>0:\n            self.depth-=1\n            if self.depth==0: self.results.append(self.buf.strip())\np=P(\"price\"); p.feed(html_text)\nprint(\"class=price の内容:\",p.results)\n"
   },
   {
    "name": "HTML内のJSON-LD構造化データを取り出す",
    "code": "# HTML内のJSON-LD構造化データを取り出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# 注意: 実アクセスする場合は、対象サイトの利用規約とrobots.txtを必ず確認してください。\n# アクセス間隔を十分に空け、大量アクセスや短時間の連続取得はしないでください。\n# 既定では内蔵サンプルHTMLだけを解析し、ネットワークには接続しません。\nTARGET_URL=\"\"  # ユーザーが対象URLを入れる変数（既定では未使用）\n\nimport json, re\nhtml_text='<script type=\"application/ld+json\">{\"@type\":\"Product\",\"name\":\"桜もち\",\"offers\":{\"price\":300}}</script><p>本文</p>'\nm=re.search(r'<script type=\"application/ld\\+json\">(.*?)</script>',html_text,re.S)\ndata=json.loads(m.group(1)) if m else {}\nprint(\"種類:\",data.get(\"@type\"))\nprint(\"名前:\",data.get(\"name\"))\nprint(\"価格:\",data.get(\"offers\",{}).get(\"price\"))\n"
   }
  ]
 },
 "py53": {
  "label": "コンピュータの仕組み：アルゴリズム実演",
  "items": [
   {
    "name": "幅優先探索（BFS）で最短の乗り換え経路",
    "code": "from collections import deque\ngraph={\"東京\":[\"品川\",\"上野\"],\"品川\":[\"東京\",\"横浜\"],\"上野\":[\"東京\",\"大宮\"],\n       \"横浜\":[\"品川\",\"鎌倉\"],\"大宮\":[\"上野\",\"高崎\"],\"鎌倉\":[\"横浜\"],\"高崎\":[\"大宮\"]}\nstart,goal=\"東京\",\"鎌倉\"\nqueue=deque([(start,[start])]); seen={start}\nwhile queue:\n    node,path=queue.popleft()\n    print(\"調べる:\",node,\"経路:\",path)\n    if node==goal:\n        print(\"最短経路:\", \" → \".join(path)); break\n    for nb in graph[node]:\n        if nb not in seen:\n            seen.add(nb); queue.append((nb,path+[nb]))"
   },
   {
    "name": "ダイクストラ法で最短距離を確定していく",
    "code": "import heapq\ngraph={\"A\":[(\"B\",4),(\"C\",1)],\"B\":[(\"D\",1)],\"C\":[(\"B\",2),(\"D\",5)],\"D\":[]}\ndist={\"A\":0}; prev={}\npq=[(0,\"A\")]\nwhile pq:\n    d,node=heapq.heappop(pq)\n    if d>dist.get(node,999): continue\n    print(f\"{node} の最短距離を {d} で確定\")\n    for nb,w in graph[node]:\n        nd=d+w\n        if nd<dist.get(nb,999):\n            dist[nb]=nd; prev[nb]=node\n            heapq.heappush(pq,(nd,nb))\n            print(f\"  {nb} を {nd} に更新（{node}経由）\")\npath=[]; cur=\"D\"\nwhile cur!=\"A\":\n    path.append(cur); cur=prev[cur]\nprint(\"A→D:\", \" → \".join([\"A\"]+path[::-1]), \"距離\",dist[\"D\"])"
   },
   {
    "name": "A*探索でゴール方向を優先する",
    "code": "import heapq\ngrid=[\".....\",\".###.\",\".....\",\".###.\",\".....\"]\nstart,goal=(0,0),(4,4)\ndef h(p): return abs(p[0]-goal[0])+abs(p[1]-goal[1])\nopenq=[(h(start),0,start,[start])]; best={start:0}\nwhile openq:\n    f,g,node,path=heapq.heappop(openq)\n    print(f\"展開{node} 実コストg={g} 推定h={h(node)} 合計f={f}\")\n    if node==goal:\n        print(\"経路:\",path); break\n    for dx,dy in [(1,0),(-1,0),(0,1),(0,-1)]:\n        nb=(node[0]+dx,node[1]+dy)\n        if 0<=nb[0]<5 and 0<=nb[1]<5 and grid[nb[0]][nb[1]]!=\"#\":\n            if g+1<best.get(nb,999):\n                best[nb]=g+1\n                heapq.heappush(openq,(g+1+h(nb),g+1,nb,path+[nb]))"
   },
   {
    "name": "クルースカル法とUnion-Findで閉路を避ける",
    "code": "edges=[(1,\"B\",\"C\"),(2,\"A\",\"B\"),(3,\"A\",\"C\"),(4,\"B\",\"D\"),(5,\"C\",\"D\")]\nparent={n:n for n in \"ABCD\"}\ndef find(x):\n    while parent[x]!=x:\n        parent[x]=parent[parent[x]]; x=parent[x]\n    return x\ntotal=0\nfor w,u,v in sorted(edges):\n    ru,rv=find(u),find(v)\n    print(f\"辺{u}-{v}({w}): 根は{ru}と{rv}\",end=\" \")\n    if ru!=rv:\n        parent[ru]=rv; total+=w; print(\"→ 採用\")\n    else:\n        print(\"→ 同じ木＝閉路になるので捨てる\")\nprint(\"総コスト:\",total)"
   },
   {
    "name": "トポロジカルソートで作業順序を決める",
    "code": "from collections import deque\ndeps={\"設計\":[],\"実装\":[\"設計\"],\"テスト\":[\"実装\"],\"文書\":[\"設計\"],\"公開\":[\"テスト\",\"文書\"]}\nindeg={k:len(v) for k,v in deps.items()}\nqueue=deque([k for k,v in indeg.items() if v==0])\norder=[]\nprint(\"入次数:\",indeg)\nwhile queue:\n    node=queue.popleft(); order.append(node)\n    print(node,\"を実行可能として取り出す\")\n    for k,v in deps.items():\n        if node in v:\n            indeg[k]-=1\n            print(f\"  {k} の残り前提が {indeg[k]} に\")\n            if indeg[k]==0: queue.append(k)\nprint(\"実行順序:\",\" → \".join(order))"
   }
  ]
 },
 "py54": {
  "label": "コンピュータの仕組み：AI風・推論・推薦",
  "items": [
   {
    "name": "k近傍法で果物の種類を分類する",
    "code": "data=[(150,7,\"りんご\"),(180,8,\"りんご\"),(120,6,\"みかん\"),(100,5,\"みかん\"),(300,12,\"なし\"),(280,11,\"なし\")]\ntarget=(160,7)\ndists=[]\nfor w,s,label in data:\n    d=((w-target[0])/100)**2+(s-target[1])**2\n    dists.append((round(d**0.5,2),label))\n    print(f\"{label} 重さ{w} 甘さ{s} 距離{d**0.5:.2f}\")\ndists.sort()\nprint(\"近い順:\",dists)\nfrom collections import Counter\nvote=Counter(label for _,label in dists[:3])\nprint(\"近い3件の多数決:\",vote,\"→\",vote.most_common(1)[0][0])"
   },
   {
    "name": "TF-IDFで文書検索の順位を付ける",
    "code": "import math\nfrom collections import Counter\ndocs=[\"猫 猫 犬 鳥\",\"犬 犬 犬 猫\",\"鳥 鳥 魚\",\"猫 魚 魚 魚\"]\nquery=\"猫\"\ndf=sum(1 for d in docs if query in d.split())\nidf=math.log(len(docs)/df)+1\nprint(f\"「{query}」を含む文書 {df}/{len(docs)} IDF={idf:.2f}\")\nresults=[]\nfor i,d in enumerate(docs):\n    words=d.split(); tf=words.count(query)/len(words)\n    score=tf*idf; results.append((score,i))\n    print(f\"文書{i}「{d}」 TF={tf:.2f} スコア={score:.3f}\")\nresults.sort(reverse=True)\nprint(\"検索順位:\",[i for _,i in results])\nprint(\"珍しい単語ほど重く、よく出る文書ほど上位\")"
   },
   {
    "name": "コサイン類似度で似た映画を推薦する",
    "code": "import math\nmovies={\"宇宙冒険\":[5,1,4,0],\"銀河戦争\":[5,2,5,0],\"恋愛物語\":[0,5,1,4],\"学園恋愛\":[1,5,0,5]}\nliked=\"宇宙冒険\"\ndef cosine(a,b):\n    dot=sum(x*y for x,y in zip(a,b))\n    na=math.sqrt(sum(x*x for x in a)); nb=math.sqrt(sum(y*y for y in b))\n    return dot/(na*nb)\nfor name,vec in movies.items():\n    if name==liked: continue\n    print(f\"{name}: 類似度 {cosine(movies[liked],vec):.3f}\")\nbest=max((cosine(movies[liked],v),k) for k,v in movies.items() if k!=liked)\nprint(\"推薦:\",best[1])\nprint(\"向きが近いベクトルほど似た好み\")"
   },
   {
    "name": "協調フィルタリングで未評価の商品を予測",
    "code": "ratings={\"A\":{\"本\":5,\"映画\":3,\"音楽\":4},\n         \"B\":{\"本\":5,\"映画\":4,\"音楽\":4,\"ゲーム\":5},\n         \"C\":{\"本\":1,\"映画\":5,\"音楽\":1,\"ゲーム\":1},\n         \"D\":{\"本\":4,\"映画\":3,\"音楽\":5,\"ゲーム\":4}}\nme=\"A\"; item=\"ゲーム\"\nnum=den=0.0\nfor user,r in ratings.items():\n    if user==me or item not in r: continue\n    common=set(ratings[me])&set(r)\n    diff=sum(abs(ratings[me][k]-r[k]) for k in common)/len(common)\n    sim=1/(1+diff)\n    print(f\"{user}: 好みの近さ{sim:.2f} 「{item}」評価{r[item]}\")\n    num+=sim*r[item]; den+=sim\nprint(f\"Aの「{item}」予測評価: {num/den:.2f} / 5\")"
   },
   {
    "name": "ナイーブベイズで迷惑メールを判定する",
    "code": "from collections import Counter\nspam=[\"当選 お金 プレゼント\",\"無料 当選 クリック\",\"お金 無料 当選\"]\nham=[\"会議 資料 明日\",\"明日 会議 連絡\",\"資料 提出 明日\"]\ndef counts(docs):\n    c=Counter()\n    for d in docs: c.update(d.split())\n    return c\ncs,ch=counts(spam),counts(ham)\nvocab=set(cs)|set(ch)\nmail=\"無料 資料 当選\".split()\nscore_s=score_h=0.5\nfor w in mail:\n    ps=(cs[w]+1)/(sum(cs.values())+len(vocab))\n    ph=(ch[w]+1)/(sum(ch.values())+len(vocab))\n    score_s*=ps; score_h*=ph\n    print(f\"単語「{w}」 迷惑側{ps:.3f} 通常側{ph:.3f}\")\nprint(f\"迷惑スコア{score_s:.5f} 通常スコア{score_h:.5f}\")\nprint(\"判定:\",\"迷惑メール\" if score_s>score_h else \"通常メール\")"
   },
   {
    "name": "決定木（情報利得で質問を選ぶ）",
    "code": "import math\n# (天気,風,外出するか)\ndata=[(\"晴\",\"弱\",\"する\"),(\"晴\",\"強\",\"しない\"),(\"雨\",\"弱\",\"しない\"),\n      (\"晴\",\"弱\",\"する\"),(\"雨\",\"強\",\"しない\"),(\"曇\",\"弱\",\"する\")]\ndef entropy(rows):\n    from collections import Counter\n    c=Counter(r[2] for r in rows); n=len(rows)\n    return -sum(v/n*math.log2(v/n) for v in c.values())\nbase=entropy(data)\nprint(f\"全体の不確かさ（エントロピー）={base:.3f}\")\nfor col,name in [(0,\"天気\"),(1,\"風\")]:\n    groups={}\n    for r in data: groups.setdefault(r[col],[]).append(r)\n    rest=sum(len(g)/len(data)*entropy(g) for g in groups.values())\n    print(f\"{name}で分けると残り{rest:.3f} 情報利得{base-rest:.3f}\")\nprint(\"利得が大きい質問から聞くのが決定木の作り方\")"
   }
  ]
 },
 "py55": {
  "label": "コンピュータの仕組み：自動生成・ランダム生成",
  "items": [
   {
    "name": "相性ルールでレシピを生成する（制約充足）",
    "code": "import random\nrandom.seed(18)\nmains=[\"鶏肉\",\"豆腐\",\"鮭\",\"豚肉\"]\nvegs=[\"玉ねぎ\",\"ピーマン\",\"にんじん\",\"ほうれん草\"]\nsauces=[\"醤油だれ\",\"味噌だれ\",\"塩レモン\",\"トマトソース\"]\nbad={(\"鮭\",\"味噌だれ\"),(\"豆腐\",\"トマトソース\")}  # 相性が悪い組み合わせ（作例）\nmade=0; tries=0\nwhile made<5 and tries<50:\n    tries+=1\n    dish=(random.choice(mains),random.choice(vegs),random.choice(sauces))\n    if (dish[0],dish[2]) in bad:\n        print(\"却下:\",dish); continue\n    made+=1; print(f\"献立{made}: {dish[0]}と{dish[1]}の{dish[2]}炒め\")\nprint(f\"{tries}回試して{made}品。制約に合うものだけ採用する\")"
   },
   {
    "name": "計算クイズと誤答選択肢を自動生成する",
    "code": "import random\nrandom.seed(33)\nfor q in range(1,6):\n    a,b=random.randint(12,89),random.randint(13,97)\n    answer=a+b\n    wrong=set()\n    while len(wrong)<3:\n        cand=answer+random.choice([-20,-10,-1,1,10,20])\n        if cand!=answer and cand>0: wrong.add(cand)\n    choices=list(wrong)+[answer]; random.shuffle(choices)\n    print(f\"問{q}: {a}+{b}=?  選択肢{choices}  正解{answer}\")\nprint(\"誤答は繰り上がり忘れ等の典型ミスから作ると良問になる\")"
   },
   {
    "name": "バックトラックで時間割を自動編成する",
    "code": "subjects=[\"国語\",\"数学\",\"英語\",\"理科\"]\nteachers={\"国語\":\"A先生\",\"数学\":\"B先生\",\"英語\":\"C先生\",\"理科\":\"D先生\"}\nslots=4\ntable=[None]*slots\ndef solve(pos,used):\n    if pos==slots: return True\n    for s in subjects:\n        if s in used: continue\n        table[pos]=s\n        print(\"  \"*pos+f\"{pos+1}限に{s}を仮置き\")\n        if solve(pos+1,used|{s}): return True\n        table[pos]=None\n    return False\nprint(\"編成成功:\",solve(0,set()))\nfor i,s in enumerate(table,1):\n    print(f\"{i}限 {s}（{teachers[s]}）\")\nprint(\"置いてみて駄目なら戻る、がバックトラック\")"
   },
   {
    "name": "音節の組み合わせで架空の名前を作る",
    "code": "import random\nrandom.seed(12)\nstarts=[\"か\",\"さ\",\"た\",\"な\",\"は\",\"ま\",\"や\",\"ら\",\"あ\",\"ゆ\",\"そ\",\"ほ\"]\nmids=[\"ら\",\"り\",\"る\",\"な\",\"に\",\"み\",\"ゆ\",\"か\",\"し\",\"と\"]\nends=[\"\",\"こ\",\"み\",\"か\",\"な\",\"り\",\"ん\",\"た\"]\nused=set()\nwhile len(used)<10:\n    name=random.choice(starts)+random.choice(mids)+random.choice(ends)\n    if name not in used:\n        used.add(name); print(name)\nprint(\"発音しやすい音節だけを組み合わせると名前らしくなる\")"
   }
  ]
 },
 "py56": {
  "label": "コンピュータの仕組み：データ解析・可視化",
  "items": [
   {
    "name": "ヒストグラムで得点の分布を見る",
    "code": "import random\nrandom.seed(4)\nscores=[random.randint(30,100) for _ in range(60)]\nbins=[0]*7\nfor s in scores:\n    bins[min((s-30)//10,6)]+=1\nfor i,c in enumerate(bins):\n    lo=30+i*10\n    print(f\"{lo:3d}〜{lo+9:3d}点 {c:2d}人 \"+\"#\"*c)\nprint(\"合計\",sum(bins),\"人 平均\",round(sum(scores)/len(scores),1))"
   },
   {
    "name": "横棒ランキング表を作る（順位付け）",
    "code": "# 横棒ランキング表を作る（順位付け）\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nsales={\"りんご\":420,\"みかん\":310,\"ぶどう\":520,\"もも\":260,\"なし\":380}\nranked=sorted(sales.items(),key=lambda kv:-kv[1])\ntop=ranked[0][1]\nfor i,(name,v) in enumerate(ranked,1):\n    bar=\"#\"*int(v/top*30)\n    print(f\"{i}位 {name:6s} {v:4d} {bar}\")\ntotal=sum(sales.values())\nprint(\"合計\",total,\"1位のシェア\",f\"{top/total*100:.1f}%\")"
   },
   {
    "name": "構成比を100%積み上げ棒で表す",
    "code": "parts={\"食費\":35,\"住居\":25,\"交通\":12,\"娯楽\":15,\"その他\":13}\ntotal=sum(parts.values())\nbar=\"\"\nmarks=\"ABCDEFGHIJ\"\nfor (name,v),mark in zip(parts.items(),marks):\n    width=round(v/total*50)\n    bar+=mark*width\n    print(f\"{mark} {name}: {v} ({v/total*100:.0f}%)\")\nprint(bar[:50])\nprint(\"全体を50文字として割合どおりに区切った\")"
   },
   {
    "name": "ヒートマップで曜日×時間帯の混雑を見る",
    "code": "import random\nrandom.seed(8)\ndays=[\"月\",\"火\",\"水\",\"木\",\"金\",\"土\",\"日\"]\nprint(\"    \"+\" \".join(f\"{h:2d}時\" for h in [9,12,15,18,21]))\nfor d,day in enumerate(days):\n    row=[]\n    for h in [9,12,15,18,21]:\n        base=80 if h in (12,18) else 40\n        if d>=5: base+=20\n        row.append(min(100,base+random.randint(-15,15)))\n    cells=\" \".join(f\"{v:3d}\" for v in row)\n    marks=\"\".join(\"■\" if v>=75 else \"□\" if v>=50 else \"・\" for v in row)\n    print(day,cells,marks)\nprint(\"■=混雑 □=普通 ・=空き\")"
   },
   {
    "name": "平均・中央値・最頻値と外れ値の影響",
    "code": "from collections import Counter\ndata=[50,52,48,51,49,50,52,300]\nmean=sum(data)/len(data)\ns=sorted(data); median=(s[3]+s[4])/2\nmode=Counter(data).most_common(1)[0][0]\nprint(\"データ:\",data)\nprint(f\"平均{mean:.1f} 中央値{median} 最頻値{mode}\")\nclean=[x for x in data if x<200]\nprint(\"外れ値300を除くと平均\",round(sum(clean)/len(clean),1))\nprint(\"外れ値があると平均だけ大きくずれる\")"
   },
   {
    "name": "IQR法で外れ値を自動検出する",
    "code": "data=sorted([48,50,51,49,52,50,53,47,51,120,49,50])\ndef q(p):\n    pos=p*(len(data)-1); lo=int(pos)\n    return data[lo]+(data[min(lo+1,len(data)-1)]-data[lo])*(pos-lo)\nq1,q3=q(0.25),q(0.75); iqr=q3-q1\nlo,hi=q1-1.5*iqr,q3+1.5*iqr\nprint(f\"Q1={q1:.1f} Q3={q3:.1f} IQR={iqr:.1f}\")\nprint(f\"正常範囲 {lo:.1f} 〜 {hi:.1f}\")\nfor v in data:\n    print(v,\"← 外れ値\" if v<lo or v>hi else \"\")"
   },
   {
    "name": "クロス集計表とカイ二乗風の偏り判定",
    "code": "# 行: 広告を見た/見ない 列: 購入した/しない\ntable=[[40,60],[20,80]]\nrow_sum=[sum(r) for r in table]\ncol_sum=[table[0][j]+table[1][j] for j in range(2)]\ntotal=sum(row_sum)\nchi=0\nfor i in range(2):\n    for j in range(2):\n        expected=row_sum[i]*col_sum[j]/total\n        chi+=(table[i][j]-expected)**2/expected\n        print(f\"実測{table[i][j]} 期待{expected:.1f}\")\nprint(f\"カイ二乗値={chi:.2f}（目安3.84超で偏りあり）\")\nprint(\"判定:\",\"関連がありそう\" if chi>3.84 else \"偶然の範囲\")"
   },
   {
    "name": "欠損値を平均・前方値で補完する",
    "code": "data=[10,12,None,15,None,None,20,22]\nknown=[x for x in data if x is not None]\nmean=sum(known)/len(known)\nby_mean=[mean if x is None else x for x in data]\nby_forward=[]; last=known[0]\nfor x in data:\n    if x is not None: last=x\n    by_forward.append(last)\nprint(\"元データ   :\",data)\nprint(\"平均で補完 :\",[round(x,1) for x in by_mean])\nprint(\"前方値補完 :\",by_forward)\nprint(\"時系列では前方値、独立データでは平均がよく使われる\")"
   },
   {
    "name": "標準化（zスコア）で偏差値を求める",
    "code": "# 標準化（zスコア）で偏差値を求める\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nimport math\nscores=[55,62,70,78,85,92,68,74]\nmean=sum(scores)/len(scores)\nsd=math.sqrt(sum((x-mean)**2 for x in scores)/len(scores))\nprint(f\"平均{mean:.1f} 標準偏差{sd:.1f}\")\nfor s in scores:\n    z=(s-mean)/sd\n    print(f\"得点{s} z={z:+.2f} 偏差値{50+10*z:.1f}\")"
   },
   {
    "name": "Min-Max正規化で尺度をそろえる",
    "code": "# Min-Max正規化で尺度をそろえる\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nheight=[150,160,170,180]\nweight=[45,55,70,85]\ndef normalize(data):\n    lo,hi=min(data),max(data)\n    return [round((x-lo)/(hi-lo),2) for x in data]\nprint(\"身長\",height,\"→\",normalize(height))\nprint(\"体重\",weight,\"→\",normalize(weight))\nprint(\"単位が違う特徴も0〜1にそろえると距離計算で公平になる\")"
   },
   {
    "name": "パレート分析（ABC分析）で重点商品を選ぶ",
    "code": "# パレート分析（ABC分析）で重点商品を選ぶ\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nsales={\"A商品\":500,\"B商品\":300,\"C商品\":120,\"D商品\":50,\"E商品\":30}\nranked=sorted(sales.items(),key=lambda kv:-kv[1])\ntotal=sum(sales.values()); cum=0\nfor name,v in ranked:\n    cum+=v; ratio=cum/total\n    rank=\"A\" if ratio<=0.8 else \"B\" if ratio<=0.95 else \"C\"\n    print(f\"{name} 売上{v} 累積{cum} ({ratio*100:.0f}%) → {rank}ランク\")\nprint(\"上位2商品で8割。管理はそこに集中する\")"
   },
   {
    "name": "コホート分析で継続率を追う",
    "code": "# コホート分析で継続率を追う\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\ncohorts={\"1月組\":[100,80,65,55],\"2月組\":[120,90,70],\"3月組\":[90,75]}\nfor name,row in cohorts.items():\n    rates=[f\"{v/row[0]*100:.0f}%\" for v in row]\n    print(name,\"人数\",row,\"継続率\",rates)\nprint(\"入った月ごとに分けて見ると、改善の効果が分かる\")\nprint(\"全体の平均だけでは新規の増減に隠れてしまう\")"
   },
   {
    "name": "ファネル分析で離脱ポイントを探す",
    "code": "steps=[(\"訪問\",10000),(\"商品閲覧\",6000),(\"カート投入\",2400),(\"購入手続き\",1200),(\"購入完了\",900)]\nfor i,(name,v) in enumerate(steps):\n    if i==0:\n        print(f\"{name}: {v}\")\n    else:\n        prev=steps[i-1][1]\n        print(f\"{name}: {v} 前段からの転換率{v/prev*100:.0f}% 離脱{prev-v}\")\nprint(f\"全体の転換率 {steps[-1][1]/steps[0][1]*100:.1f}%\")\nworst=min(range(1,len(steps)),key=lambda i:steps[i][1]/steps[i-1][1])\nprint(\"最も離脱が多いのは\",steps[worst-1][0],\"→\",steps[worst][0])"
   },
   {
    "name": "RFM分析で顧客をセグメント分けする",
    "code": "# RFM分析で顧客をセグメント分けする\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\ncustomers=[(\"佐藤\",5,12,80000),(\"鈴木\",90,2,5000),(\"高橋\",20,6,30000),(\"田中\",180,1,2000)]\n# (名前, 最終購入からの日数, 購入回数, 合計金額)\nfor name,recency,freq,money in customers:\n    r=5 if recency<=30 else 3 if recency<=90 else 1\n    f=5 if freq>=10 else 3 if freq>=4 else 1\n    m=5 if money>=50000 else 3 if money>=10000 else 1\n    total=r+f+m\n    seg=\"優良\" if total>=12 else \"育成\" if total>=7 else \"離脱気味\"\n    print(f\"{name} R{r} F{f} M{m} 合計{total} → {seg}\")"
   },
   {
    "name": "単語頻度を大きさで表す（ワードクラウド風）",
    "code": "# 単語頻度を大きさで表す（ワードクラウド風）\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nfrom collections import Counter\ntext=\"猫 犬 猫 鳥 猫 犬 魚 猫 犬 鳥 猫 魚 犬 猫\"\ncounts=Counter(text.split())\nfor word,c in counts.most_common():\n    print(word*c,f\"({c}回)\")\ntotal=sum(counts.values())\nfor word,c in counts.most_common():\n    print(f\"{word}: {c/total*100:.0f}%\")\nprint(\"よく出る語ほど大きく描くのがワードクラウド\")"
   }
  ]
 },
 "py57": {
  "label": "コンピュータの仕組み：コンピュータ内部の仕組み",
  "items": [
   {
    "name": "進数変換表（2進・8進・10進・16進）",
    "code": "# 進数変換表（2進・8進・10進・16進）\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nprint(\"10進  2進      8進  16進\")\nfor n in [0,1,5,10,15,16,31,64,127,255]:\n    print(f\"{n:4d}  {n:08b}  {n:3o}  {n:02X}\")\nvalue=int(\"101101\",2)\nprint(\"2進101101 =\",value)\nprint(\"16進FF =\",int(\"FF\",16))\nprint(\"1桁の16進数はちょうど4ビット分\")"
   },
   {
    "name": "ビット演算電卓（AND・OR・XOR・NOT）",
    "code": "a,b=0b1100,0b1010\nprint(f\"a={a:04b} ({a})  b={b:04b} ({b})\")\nprint(f\"a AND b = {a&b:04b} ({a&b})  両方1の所\")\nprint(f\"a OR  b = {a|b:04b} ({a|b})  どちらか1の所\")\nprint(f\"a XOR b = {a^b:04b} ({a^b})  違う所\")\nprint(f\"NOT a（4ビット）= {~a&0b1111:04b}\")\nflags=0\nflags|=0b0100; print(f\"ビット2を立てる: {flags:04b}\")\nflags&=~0b0100; print(f\"ビット2を消す  : {flags:04b}\")\nprint(\"権限フラグ等は1つの数に複数スイッチを詰める\")"
   },
   {
    "name": "ビットシフトで掛け算・割り算する",
    "code": "# ビットシフトで掛け算・割り算する\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nn=13\nprint(\"n =\",n,format(n,\"08b\"))\nfor s in range(1,5):\n    print(f\"左へ{s}シフト {n<<s:4d} = {n}×{2**s}  {n<<s:08b}\")\nfor s in range(1,4):\n    print(f\"右へ{s}シフト {n>>s:4d} = {n}÷{2**s}の商  {n>>s:08b}\")\nprint(\"末尾ビットが1なら奇数:\",bool(n&1))\nprint(\"シフトは2の累乗の乗除を高速に行う\")"
   },
   {
    "name": "2の補数で負の数を表す仕組み",
    "code": "# 2の補数で負の数を表す仕組み\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\ndef to_bits(n,width=8):\n    return format(n%(1<<width),f\"0{width}b\")\nfor n in [5,-5,127,-128,-1,0]:\n    print(f\"{n:5d} → {to_bits(n)}\")\na,b=5,-3\nresult=int(to_bits(a),2)+int(to_bits(b),2)\nprint(f\"{a}+({b}): {to_bits(a)}+{to_bits(b)}={to_bits(result)}\")\nprint(\"8ビットを超えた分を捨てると\",result%256,\"→ 符号付きでは\",result%256-256 if result%256>=128 else result%256)\nprint(\"引き算も足し算回路でできるのが2の補数の利点\")"
   },
   {
    "name": "浮動小数点（IEEE754）の符号・指数・仮数",
    "code": "# 浮動小数点（IEEE754）の符号・指数・仮数\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nimport struct\nfor value in [1.5,-2.25,0.1,100.0]:\n    bits=struct.unpack(\">I\",struct.pack(\">f\",value))[0]\n    sign=(bits>>31)&1\n    exp=((bits>>23)&0xFF)-127\n    frac=bits&0x7FFFFF\n    print(f\"{value}: {bits:032b}\")\n    print(f\"  符号{sign} 指数{exp} 仮数部{frac:023b}\")\nprint(\"0.1が割り切れないのは2進の有限桁で表すため\")"
   },
   {
    "name": "UTF-8のバイト列と文字数を調べる",
    "code": "# UTF-8のバイト列と文字数を調べる\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nfor text in [\"A\",\"あ\",\"桜\",\"😀\",\"Hello世界\"]:\n    data=text.encode(\"utf-8\")\n    print(f\"{text}: {len(text)}文字 {len(data)}バイト {data.hex(' ')}\")\ns=\"言語職人\"\nprint(s,\"は\",len(s),\"文字\",len(s.encode(\"utf-8\")),\"バイト\")\nprint(\"日本語はUTF-8で主に3バイト、絵文字は4バイト\")"
   },
   {
    "name": "容量換算ツール（B・KB・MB・GB・TB）",
    "code": "def human(n):\n    units=[\"B\",\"KB\",\"MB\",\"GB\",\"TB\",\"PB\"]\n    v=float(n); i=0\n    while v>=1024 and i<len(units)-1:\n        v/=1024; i+=1\n    return f\"{v:.2f} {units[i]}\"\nfor n in [500,2048,1536000,5_000_000_000,2_500_000_000_000]:\n    print(f\"{n:,} B = {human(n)}\")\nprint(\"1GB =\",1024**3,\"バイト（1024倍ずつ）\")\nprint(\"10進の1GB=10億バイトとの差が容量表示の食い違いの原因\")"
   },
   {
    "name": "通信速度と転送時間の換算",
    "code": "# 通信速度と転送時間の換算\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\ndef transfer(size_mb,speed_mbps):\n    seconds=size_mb*8/speed_mbps  # バイト→ビット\n    return seconds\nfor size in [100,1000,10000]:\n    for speed in [10,100,1000]:\n        sec=transfer(size,speed)\n        print(f\"{size}MB を {speed}Mbps で: {sec:.1f}秒（{sec/60:.1f}分）\")\nprint(\"速度はビット/秒、容量はバイト。8倍の違いに注意\")"
   },
   {
    "name": "IPアドレスとサブネット計算",
    "code": "import ipaddress\nnet=ipaddress.ip_network(\"192.168.1.0/24\")\nprint(\"ネットワーク:\",net)\nprint(\"アドレス総数:\",net.num_addresses,\"使えるホスト数:\",net.num_addresses-2)\nprint(\"範囲:\",net.network_address,\"〜\",net.broadcast_address)\nhost=ipaddress.ip_address(\"192.168.1.50\")\nprint(host,\"はこのネットワーク内:\",host in net)\nnet2=ipaddress.ip_network(\"10.0.0.0/16\")\nprint(net2,\"のホスト数:\",net2.num_addresses-2)\nprint(\"/24は先頭24ビットがネットワーク部という意味\")"
   },
   {
    "name": "色コード変換（RGB・HEX・HSL）",
    "code": "# 色コード変換（RGB・HEX・HSL）\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nimport colorsys\ndef show(r,g,b):\n    hexcode=f\"#{r:02X}{g:02X}{b:02X}\"\n    h,l,s=colorsys.rgb_to_hls(r/255,g/255,b/255)\n    print(f\"RGB({r},{g},{b}) = {hexcode}  HSL({h*360:.0f}°,{s*100:.0f}%,{l*100:.0f}%)\")\nshow(255,99,71); show(30,144,255); show(50,205,50); show(128,128,128)\nh,l,s=0.6,0.5,1.0\nr,g,b=[round(x*255) for x in colorsys.hls_to_rgb(h,l,s)]\nprint(f\"HSL(216°,100%,50%) → RGB({r},{g},{b}) #{r:02X}{g:02X}{b:02X}\")"
   },
   {
    "name": "チェックサムでデータの破損を検出する",
    "code": "def checksum(data):\n    return sum(data)%256\nmessage=b\"HELLO\"\ncs=checksum(message)\nprint(\"データ:\",message,\"チェックサム:\",cs)\nreceived=b\"HELLO\"\nprint(\"受信側で再計算:\",checksum(received),\"一致:\",checksum(received)==cs)\ndamaged=b\"HELLP\"\nprint(\"1文字壊れた場合:\",checksum(damaged),\"一致:\",checksum(damaged)==cs)\nprint(\"合計が合わなければどこか壊れていると分かる\")"
   },
   {
    "name": "CRC計算で誤りを検出する仕組み",
    "code": "def crc8(data,poly=0x07):\n    crc=0\n    for byte in data:\n        crc^=byte\n        for _ in range(8):\n            crc=((crc<<1)^poly)&0xFF if crc&0x80 else (crc<<1)&0xFF\n    return crc\nfor msg in [b\"ABC\",b\"ABD\",b\"HELLO\",b\"HELLP\"]:\n    print(msg,\"CRC=\",hex(crc8(msg)))\nprint(\"1ビット違うだけでもCRCは大きく変わる\")\nprint(\"ZIPや通信で使われる誤り検出の仕組み\")"
   },
   {
    "name": "ハミング符号で1ビット誤りを直す",
    "code": "# データ4ビット d1 d2 d3 d4 に検査ビット3つを付ける(7,4)\nd=[1,0,1,1]\np1=d[0]^d[1]^d[3]; p2=d[0]^d[2]^d[3]; p3=d[1]^d[2]^d[3]\ncode=[p1,p2,d[0],p3,d[1],d[2],d[3]]\nprint(\"符号語:\",code)\nbroken=code[:]; broken[4]^=1\nprint(\"5番目が反転:\",broken)\ns1=broken[0]^broken[2]^broken[4]^broken[6]\ns2=broken[1]^broken[2]^broken[5]^broken[6]\ns3=broken[3]^broken[4]^broken[5]^broken[6]\npos=s1+2*s2+4*s3\nprint(f\"シンドローム {s3}{s2}{s1} → 誤り位置は{pos}番目\")\nbroken[pos-1]^=1\nprint(\"訂正後:\",broken,\"元通り:\",broken==code)"
   },
   {
    "name": "エンディアン（バイトの並び順）を比べる",
    "code": "# エンディアン（バイトの並び順）を比べる\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nimport struct\nvalue=0x12345678\nlittle=struct.pack(\"<I\",value)\nbig=struct.pack(\">I\",value)\nprint(f\"値 {value:#010x}\")\nprint(\"リトルエンディアン:\",little.hex(\" \"),\"（下位バイトが先）\")\nprint(\"ビッグエンディアン:\",big.hex(\" \"),\"（上位バイトが先）\")\nprint(\"読み戻し:\",hex(struct.unpack(\"<I\",little)[0]),hex(struct.unpack(\">I\",big)[0]))\nprint(\"x86はリトル、ネットワーク通信はビッグが標準\")"
   },
   {
    "name": "Base64変換の仕組み（3バイト→4文字）",
    "code": "# Base64変換の仕組み（3バイト→4文字）\n# 値を変えて結果の変化を確かめてみましょう\n# 過程を表示するので、途中の計算も追えます\n# 標準ライブラリのみで動きます\nimport base64\nfor text in [\"A\",\"AB\",\"ABC\",\"こんにちは\"]:\n    data=text.encode(\"utf-8\")\n    encoded=base64.b64encode(data).decode()\n    print(f\"{text}: {len(data)}バイト → {encoded}（{len(encoded)}文字）\")\n    print(\"  復号:\",base64.b64decode(encoded).decode(\"utf-8\"))\nprint(\"6ビットずつ区切って64種類の文字に割り当てる\")\nprint(\"サイズは約4/3倍になる\")"
   }
  ]
 },
 "py58": {
  "label": "シミュレーション・計算：物理",
  "items": [
   {
    "name": "放物運動の軌跡と到達距離",
    "code": "# 簡易モデル：空気抵抗なしの学習用で、現実の予測ではありません\nimport math\nv0, ang, g = 28.0, math.radians(42), 9.81\nvx, vy = v0*math.cos(ang), v0*math.sin(ang)\nflight = 2*vy/g\nprint(f\"初速{v0}m/s 角度42度 滞空{flight:.2f}秒 到達{vx*flight:.1f}m\")\nfor i in range(11):\n    t = flight*i/10\n    x, y = vx*t, vy*t-0.5*g*t*t\n    print(f\"{t:4.2f}s x={x:5.1f}m y={y:5.1f}m \" + \"*\"*int(y))\nprint(\"観察：最高点は滞空時間の半分付近に現れます\")\n"
   },
   {
    "name": "振り子の周期と糸の長さ逆算計算機",
    "code": "# 簡易モデル：小角近似の学習用計算で、現実の予測ではありません\nimport math\ng = 9.81\nprint(\"糸の長さ 周期 1分間の往復回数\")\nfor length in [0.25,0.5,1.0,1.5,2.0,4.0]:\n    period = 2*math.pi*math.sqrt(length/g)\n    print(f\"{length:.2f}m {period:.3f}秒 {60/period:.1f}回 \" + \"#\"*int(period*10))\nfor target in [1.0,2.0,3.0]:\n    need = g*(target/(2*math.pi))**2\n    print(f\"周期{target:.0f}秒に必要な糸の長さ 約{need:.2f}m\")\n"
   },
   {
    "name": "ばね定数と固有振動数の計算機",
    "code": "# 簡易モデル：線形ばねの学習用計算で、現実の予測ではありません\nimport math\nprint(\"質量 ばね定数 固有振動数 静的たわみ\")\nfor mass, k in [(1,100),(5,500),(10,1000),(50,5000),(70,20000)]:\n    freq = math.sqrt(k/mass)/(2*math.pi)\n    sag_mm = mass*9.81/k*1000\n    print(f\"{mass:3d}kg {k:6d}N/m {freq:5.2f}Hz {sag_mm:6.1f}mm \" + \"#\"*int(freq*8))\nprint(\"防振設計では固有振動数を励振周波数から離すのが基本です\")\n"
   },
   {
    "name": "空気抵抗つき落下と終端速度",
    "code": "# 簡易モデル：抵抗が速度の二乗に比例する学習用で、現実の予測ではありません\nm, g, drag = 2.0, 9.81, 0.08\nv = y = 0.0; dt = 0.5\nv_term = (m*g/drag)**0.5\nprint(f\"質量{m}kg 終端速度の目安{v_term:.1f}m/s\")\nfor step in range(13):\n    print(f\"{step*dt:4.1f}s 速度{v:5.1f}m/s 落下{y:6.1f}m \" + \"#\"*int(v))\n    a = g - drag*v*v/m\n    v += a*dt; y += v*dt\nprint(\"観察：加速度が0に近づくと速度はほぼ一定になります\")\n"
   },
   {
    "name": "斜面を滑る物体の停止距離計算",
    "code": "# 簡易モデル：摩擦係数一定の学習用計算で、現実の予測ではありません\nimport math\ng = 9.81\nprint(\"角度 摩擦係数  加速度  10m/sから止まる距離\")\nfor deg, mu in [(0,0.3),(5,0.3),(10,0.3),(10,0.1),(20,0.5)]:\n    th = math.radians(deg)\n    a = g*(math.sin(th)-mu*math.cos(th))  # 下り向き正\n    if a >= 0:\n        print(f\"{deg:3d}度  {mu:.1f}   {a:+.2f}  止まらず加速\")\n    else:\n        print(f\"{deg:3d}度  {mu:.1f}   {a:+.2f}  {100/(2*-a):.1f}m\")\nprint(\"観察：tan角度が摩擦係数を超えると滑り続けます\")\n"
   },
   {
    "name": "衝突の運動量保存と反発係数",
    "code": "# 簡易モデル：一次元衝突の学習用計算で、現実の予測ではありません\nm1, m2, u1, u2 = 3.0, 1.0, 6.0, -2.0\nprint(f\"衝突前 運動量{m1*u1+m2*u2:.1f}kg·m/s\")\nfor e in [0.0, 0.5, 1.0]:\n    v1 = (m1*u1+m2*u2 + m2*e*(u2-u1))/(m1+m2)\n    v2 = (m1*u1+m2*u2 + m1*e*(u1-u2))/(m1+m2)\n    ke = 0.5*m1*v1*v1+0.5*m2*v2*v2\n    print(f\"反発係数{e:.1f}: v1={v1:+.2f} v2={v2:+.2f} 運動エネルギー{ke:.1f}J\")\nprint(\"観察：運動量は保存されてもエネルギーは減ることがあります\")\n"
   },
   {
    "name": "円運動の向心力と回転数換算",
    "code": "# 簡易モデル：等速円運動の学習用計算で、現実の予測ではありません\nimport math\nm, r = 0.5, 0.40\nprint(\"回転数rpm 角速度rad/s 速さm/s 向心力N\")\nfor rpm in [30, 60, 120, 240, 480]:\n    w = rpm*2*math.pi/60\n    print(f\"{rpm:5d} {w:10.2f} {w*r:7.2f} {m*w*w*r:8.1f} \" + \"#\"*int(m*w*w*r/5))\nprint(\"観察：回転数を2倍にすると向心力は4倍になります\")\n"
   },
   {
    "name": "てこの釣り合いとトルク計算",
    "code": "# 簡易モデル：支点まわりのトルクだけの学習用計算です\ng = 9.81\nleft_mass, left_arm = 12.0, 0.8\ntorque = left_mass*g*left_arm\nprint(f\"左側トルク {torque:.1f}N·m を釣り合わせる右側の質量\")\nfor arm in [0.4, 0.8, 1.2, 1.6, 2.4]:\n    need = torque/(g*arm)\n    print(f\"腕の長さ{arm:.1f}m → {need:5.1f}kg \" + \"#\"*int(need))\nprint(\"観察：腕を長くするほど小さい力で釣り合います\")\n"
   },
   {
    "name": "仕事率と電力量の換算表",
    "code": "# 簡易モデル：単位換算の学習用計算で、料金の予測ではありません\nprint(\"機器        電力W  3時間の電力量kWh  馬力換算\")\ndevices = [(\"LED照明\",12),(\"冷蔵庫\",90),(\"洗濯機\",450),(\"エアコン\",1100),(\"電子レンジ\",1500)]\nfor name, w in devices:\n    kwh = w*3/1000\n    print(f\"{name:<10} {w:5d}  {kwh:8.3f}          {w/735.5:.3f}PS \" + \"#\"*int(kwh*10))\ntotal = sum(w for _,w in devices)*3/1000\nprint(f\"全部を3時間使うと合計 {total:.2f}kWh\")\n"
   },
   {
    "name": "抵抗の直列・並列合成計算機",
    "code": "# 簡易モデル：理想抵抗の学習用計算で、実回路の予測ではありません\nresistors = [100, 220, 470]\nseries = sum(resistors)\nparallel = 1/sum(1/r for r in resistors)\nmixed = resistors[0] + 1/(1/resistors[1]+1/resistors[2])\nprint(\"抵抗(Ω):\", resistors)\nprint(f\"全部直列      {series:.1f}Ω\")\nprint(f\"全部並列      {parallel:.1f}Ω\")\nprint(f\"100+(220//470) {mixed:.1f}Ω\")\nfor v in [3, 5, 9, 12]:\n    print(f\"電源{v}Vを並列合成にかけると電流{v/parallel*1000:.0f}mA\")\n"
   },
   {
    "name": "オームの法則と発熱電力の表",
    "code": "# 簡易モデル：抵抗値一定の学習用計算で、現実の予測ではありません\nr = 47.0\nprint(f\"抵抗{r}Ω 電圧 電流 電力\")\nfor v in [1.5, 3, 5, 9, 12, 24]:\n    i, p = v/r, v*v/r\n    print(f\"{v:5.1f}V {i*1000:7.0f}mA {p:6.2f}W \" + \"#\"*int(p*2))\nprint(\"観察：電圧を2倍にすると電力は4倍になります\")\nprint(\"部品の定格電力以下か必ず確認してください\")\n"
   },
   {
    "name": "コンデンサの充放電と時定数",
    "code": "# 簡易モデル：RC回路の学習用で、現実の予測ではありません\nimport math\nR, C, V0 = 10000, 470e-6, 5.0\ntau = R*C\nprint(f\"時定数τ=RC={tau:.2f}秒 充電電圧の推移\")\nfor i in range(11):\n    t = tau*i/2\n    v = V0*(1-math.exp(-t/tau))\n    print(f\"{t:4.1f}s {v:.2f}V \" + \"#\"*int(v*10))\nprint(f\"約{5*tau:.1f}秒(5τ)でほぼ満充電とみなします\")\n"
   },
   {
    "name": "壁の熱伝導と必要断熱厚さ",
    "code": "# 簡易モデル：一次元定常熱伝導の学習用計算で、現実の予測ではありません\narea, dtemp, k = 12.0, 18.0, 0.04  # 断熱材の熱伝導率W/(m·K)\nprint(f\"壁面積{area}m² 温度差{dtemp}K 断熱材k={k}\")\nfor thick_mm in [25, 50, 100, 150, 200]:\n    q = k*area*dtemp/(thick_mm/1000)\n    print(f\"厚さ{thick_mm:3d}mm 熱流量{q:6.1f}W \" + \"#\"*int(q/10))\nprint(\"観察：厚さを2倍にすると熱流量は半分になります\")\nprint('熱貫流率の目安は厚さ100mmで', round(0.04/0.1,2), 'W/(m²·K)です')\nprint('窓や隙間風からの熱損失は別に見積もります')\nprint('断熱を厚くするほど省エネ効果の伸びは鈍ります')\n"
   },
   {
    "name": "水を温める熱量と加熱時間計算",
    "code": "# 簡易モデル：熱損失なしの学習用計算で、現実の予測ではありません\nc = 4186  # 水の比熱 J/(kg·K)\nprint(\"水量 温度上昇 必要熱量  1000Wヒーターの時間\")\nfor kg, dt in [(0.5,80),(1,80),(2,50),(5,40),(10,30)]:\n    q = kg*c*dt\n    print(f\"{kg:4.1f}kg {dt:3d}K {q/1000:8.0f}kJ {q/1000/60:7.1f}分 \" + \"#\"*int(q/200000))\nprint(\"実際は容器や空気への熱損失で長くなります\")\nprint('1kWhは3.6MJです。熱量をkWhに直すと電気代の目安になります')\nprint('沸騰後は蒸発でも熱が失われます')\nprint('ふたをすると加熱時間は短くなります')\n"
   },
   {
    "name": "浮力と喫水の計算",
    "code": "# 簡易モデル：静水中の浮力の学習用計算で、現実の予測ではありません\nrho, g = 1000, 9.81\nprint(\"物体の密度  体積  浮力  浮く割合\")\nfor name, dens, vol in [(\"木材\",600,0.02),(\"氷\",917,0.02),(\"プラスチック\",950,0.02),(\"アルミ\",2700,0.02)]:\n    buoy = rho*vol*g\n    weight = dens*vol*g\n    ratio = min(dens/rho, 1.0)\n    state = \"浮く\" if dens < rho else \"沈む\"\n    print(f\"{name:<8} {dens:4d}kg/m³ 浮力{buoy:.0f}N 重さ{weight:.0f}N 沈む割合{ratio*100:.0f}% {state}\")\n"
   },
   {
    "name": "配管の流量・流速・管径計算",
    "code": "# 簡易モデル：連続の式だけの学習用計算で、圧力損失は含みません\nimport math\nflow_l_min = 30.0\nq = flow_l_min/1000/60  # m³/s\nprint(f\"流量{flow_l_min}L/分 のときの管内流速\")\nfor d_mm in [13, 20, 25, 32, 40, 50]:\n    area = math.pi*(d_mm/1000)**2/4\n    v = q/area\n    print(f\"内径{d_mm:2d}mm 流速{v:5.2f}m/s \" + \"#\"*int(v*5))\nprint(\"観察：径を大きくすると流速は断面積に反比例して下がります\")\n"
   },
   {
    "name": "ベルヌーイの定理で圧力差を求める",
    "code": "# 簡易モデル：非圧縮・損失なしの学習用計算で、現実の予測ではありません\nrho = 1000\nprint(\"細い部分の流速 圧力低下  水柱換算\")\nv1 = 1.0\nfor v2 in [1.5, 2, 3, 4, 6]:\n    dp = 0.5*rho*(v2*v2-v1*v1)\n    print(f\"{v2:.1f}m/s {dp/1000:7.2f}kPa {dp/(rho*9.81):5.2f}m \" + \"#\"*int(dp/1000))\nprint(\"観察：速い流れほど圧力が下がります（ベンチュリ効果）\")\n"
   },
   {
    "name": "音速の温度補正とエコー距離",
    "code": "# 簡易モデル：乾燥空気の近似式による学習用計算です\nprint(\"気温  音速   往復0.5秒のエコー距離\")\nfor temp in [-10, 0, 10, 20, 30, 40]:\n    c = 331.3 + 0.606*temp\n    dist = c*0.5/2\n    print(f\"{temp:3d}℃ {c:.1f}m/s {dist:.1f}m \" + \"#\"*int(dist/3))\nprint(\"雷の光と音の差3秒なら約1km、という目安もここから来ます\")\nprint('湿度が高いと音速はわずかに速くなります')\nprint('超音波距離センサーも同じ原理で距離を測ります')\nprint('温度補正をしないと数%の誤差が出ます')\n"
   },
   {
    "name": "薄レンズの結像公式計算機",
    "code": "# 簡易モデル：薄レンズ近似の学習用計算で、収差は含みません\nf = 50.0  # 焦点距離mm\nprint(f\"焦点距離{f}mm 物体距離 像距離 倍率\")\nfor do in [60, 75, 100, 150, 300, 1000]:\n    di = 1/(1/f - 1/do)\n    mag = -di/do\n    print(f\"{do:5d}mm {di:7.1f}mm {mag:+.2f}倍 \" + \"#\"*int(di/10))\nprint(\"観察：物体が焦点に近いほど像は遠く大きく写ります\")\n"
   },
   {
    "name": "屈折のスネルの法則計算",
    "code": "# 簡易モデル：単色光の学習用計算で、現実の予測ではありません\nimport math\nn1, n2 = 1.00, 1.33  # 空気→水\nprint(\"入射角 屈折角 全反射の臨界角(水中から)\")\ncritical = math.degrees(math.asin(n1/n2))\nfor deg in [0, 15, 30, 45, 60, 75, 89]:\n    s = n1*math.sin(math.radians(deg))/n2\n    refr = math.degrees(math.asin(s))\n    print(f\"{deg:3d}度 {refr:6.1f}度 \" + \"#\"*int(refr/2))\nprint(f\"水中から空気への臨界角は約{critical:.1f}度です\")\n"
   },
   {
    "name": "ドップラー効果の周波数計算",
    "code": "# 簡易モデル：音源が動く場合の学習用計算で、現実の予測ではありません\nc, f0 = 343.0, 440.0\nprint(f\"音源{f0}Hz 接近・遠ざかる速さと聞こえる高さ\")\nfor vs in [-30, -15, 0, 15, 30]:\n    f = f0*c/(c-vs)  # vs正=接近\n    label = \"接近\" if vs > 0 else (\"遠ざかる\" if vs < 0 else \"静止\")\n    print(f\"{label} {abs(vs):2d}m/s → {f:.1f}Hz \" + \"#\"*int((f-400)/2))\nprint(\"救急車のサイレンが通り過ぎると低く聞こえる理由です\")\n"
   },
   {
    "name": "電磁波の波長・周波数・光子エネルギー",
    "code": "# 簡易モデル：真空中の換算の学習用計算です\nc, h, ev = 2.998e8, 6.626e-34, 1.602e-19\nbands = [(\"FMラジオ\",80e6),(\"Wi-Fi\",2.4e9),(\"赤外線\",3e13),(\"可視光(緑)\",5.7e14),(\"紫外線\",1e15),(\"X線\",3e18)]\nprint(\"種類        周波数      波長        光子エネルギー\")\nfor name, f in bands:\n    lam = c/f; energy = h*f/ev\n    print(f\"{name:<10} {f:.2e}Hz {lam:.3e}m {energy:.3e}eV\")\nprint(\"観察：周波数が高いほど波長は短く、光子1個のエネルギーは大きい\")\n"
   },
   {
    "name": "駆動振動の共振曲線",
    "code": "# 簡易モデル：強制振動の定常振幅だけの学習用で、現実の予測ではありません\nimport math\nf0, zeta = 5.0, 0.08\nprint(f\"固有振動数{f0}Hz 減衰比{zeta} 駆動周波数と振幅比\")\nfor f in [1,2,3,4,4.5,5,5.5,6,8,10]:\n    r = f/f0\n    amp = 1/math.sqrt((1-r*r)**2 + (2*zeta*r)**2)\n    print(f\"{f:4.1f}Hz 振幅比{amp:5.2f} \" + \"#\"*int(amp*4))\nprint(\"観察：固有振動数付近で振幅が急に大きくなります\")\n"
   },
   {
    "name": "熱膨張による長さの変化計算",
    "code": "# 簡易モデル：線膨張係数一定の学習用計算で、現実の予測ではありません\nlength, dtemp = 10.0, 40.0\nmaterials = [(\"鉄\",12e-6),(\"アルミ\",23e-6),(\"銅\",17e-6),(\"コンクリート\",10e-6),(\"ガラス\",9e-6),(\"インバー合金\",1.5e-6)]\nprint(f\"長さ{length}m 温度変化{dtemp}K の伸び\")\nfor name, alpha in materials:\n    dl = length*alpha*dtemp*1000\n    print(f\"{name:<12} {dl:.2f}mm \" + \"#\"*int(dl*4))\nprint(\"橋やレールの継ぎ目に隙間がある理由です\")\n"
   },
   {
    "name": "冷却時間の逆算計算機",
    "code": "# 簡易モデル：周囲温度一定の学習用計算で、現実の予測ではありません\nimport math\nroom, start, k = 22.0, 85.0, 0.045\nprint(f\"室温{room}℃ 初期{start}℃ 冷却係数{k}/分\")\nfor target in [70,60,50,40,35,30]:\n    minutes = -math.log((target-room)/(start-room))/k\n    print(f\"{target}℃まで 約{minutes:.0f}分 \" + \"#\"*int(minutes))\nprint(\"容器や風で冷却係数が変わるため、実測で合わせてください\")\n"
   }
  ]
 },
 "py59": {
  "label": "シミュレーション・計算：生態・自然",
  "items": [
   {
    "name": "個体数が目標に達する年数の計算",
    "code": "# 簡易モデル：ロジスティック成長の学習用計算で、現実の予測ではありません\nimport math\npop0, capacity, r = 20.0, 1000.0, 0.35\nprint(f\"初期{pop0:.0f} 環境収容力{capacity:.0f} 増殖率{r}\")\nfor target in [100,250,500,750,900,990]:\n    years = math.log(target*(capacity-pop0)/(pop0*(capacity-target)))/r\n    print(f\"{target:4d}に達するまで 約{years:.1f}年 \" + \"#\"*int(years*3))\nprint(\"収容力に近づくほど到達までの年数は急に伸びます\")\n"
   },
   {
    "name": "捕食者と被食者の周期変動",
    "code": "# 簡易モデル：ロトカ・ヴォルテラ式の学習用で、現実の予測ではありません\nprey, pred = 60.0, 12.0\nprint(\"年 被食者 捕食者\")\nfor year in range(31):\n    if year % 3 == 0:\n        print(f\"{year:2d} {prey:6.1f} {pred:6.1f} \" + \"う\"*int(prey/10) + \" \" + \"き\"*int(pred/3))\n    d_prey = 0.6*prey - 0.02*prey*pred\n    d_pred = 0.01*prey*pred - 0.4*pred\n    prey = max(prey+d_prey*0.2, 1); pred = max(pred+d_pred*0.2, 1)\nprint(\"観察：捕食者の山は被食者の山より少し遅れて来ます\")\n"
   },
   {
    "name": "森林の病害が格子状に広がる様子",
    "code": "# 簡易モデル：隣接感染だけの学習用で、現実の予測ではありません\nimport random\nrandom.seed(7)\nn = 15\ngrid = [[0]*n for _ in range(n)]; grid[7][7] = 1\nfor day in range(7):\n    infected = sum(sum(row) for row in grid)\n    print(f\"{day}日目 感染木{infected}本\")\n    nxt = [row[:] for row in grid]\n    for y in range(n):\n        for x in range(n):\n            if grid[y][x] == 0:\n                nb = sum(grid[yy][xx] for yy,xx in [(y-1,x),(y+1,x),(y,x-1),(y,x+1)] if 0<=yy<n and 0<=xx<n)\n                if nb and random.random() < 0.35*nb:\n                    nxt[y][x] = 1\n    grid = nxt\nfor row in grid:\n    print(\"\".join(\"■\" if c else \"・\" for c in row))\n"
   },
   {
    "name": "森林遷移をマルコフ連鎖で追う",
    "code": "# 簡易モデル：遷移確率固定の学習用で、現実の予測ではありません\n# 状態: 草地, 低木, 若い林, 成熟林\nstate = [1.0, 0.0, 0.0, 0.0]\ntrans = [[0.7,0.3,0,0],[0.05,0.65,0.3,0],[0,0.05,0.75,0.2],[0.02,0,0.08,0.9]]\nnames = [\"草地\",\"低木\",\"若い林\",\"成熟林\"]\nfor decade in range(11):\n    print(f\"{decade*10:3d}年後 \" + \" \".join(f\"{n}{p*100:4.0f}%\" for n,p in zip(names,state)))\n    state = [sum(state[i]*trans[i][j] for i in range(4)) for j in range(4)]\nprint(\"観察：攪乱があると成熟林100%にはなりません\")\n"
   },
   {
    "name": "動物図鑑：跳躍の高さとエネルギー計算",
    "code": "# 簡易モデル：図鑑データは作例の近似・目安で、現実の予測ではありません\nimport math\nanimals = [(\"ノミ\",0.0005,0.20),(\"バッタ\",0.002,0.30),(\"カエル\",0.05,0.60),(\"カンガルー\",50,1.80),(\"人間(垂直跳び)\",70,0.60)]\nprint(\"動物 体重 跳躍高さ 必要な初速 位置エネルギー\")\nfor name, kg, height in animals:\n    v = math.sqrt(2*9.81*height)\n    energy = kg*9.81*height\n    print(f\"{name:<14} {kg:g}kg {height:.2f}m {v:.2f}m/s {energy:.3f}J \" + \"#\"*int(height*20))\nprint(\"注記：内蔵データは近似・目安の作例です。跳び方で変わります\")\n"
   },
   {
    "name": "動物図鑑：走る速さと体重の比較",
    "code": "# 簡易モデル：図鑑データは作例の近似・目安で、現実の予測ではありません\nanimals = [(\"チーター\",58,100),(\"競走馬\",500,70),(\"グレイハウンド\",30,72),(\"ライオン\",190,80),(\"人間(短距離)\",70,37),(\"カバ\",1500,30)]\nprint(\"動物 体重 最高速度の目安 10秒で進む距離\")\nfor name, kg, kmh in animals:\n    dist = kmh/3.6*10\n    print(f\"{name:<14} {kg:5d}kg {kmh:3d}km/h {dist:5.0f}m \" + \"#\"*int(kmh/2))\nprint(\"注記：内蔵データは近似・目安の作例です。個体や条件で変わります\")\nprint('速さだけでなく持続できる距離も動物ごとに違います')\nprint('注記：最高速度は瞬間的な値の目安です')\nprint('体重が大きいほど加速には大きな力が必要です')\n"
   },
   {
    "name": "土壌水分バランスと灌水必要量計算",
    "code": "# 簡易モデル：土壌水分の出入りだけの学習用計算で、現実の予測ではありません\nmoisture, capacity = 55.0, 100.0  # mm\nrain = [0,0,12,0,0,3,0,0,20,0]\nevap = [4,5,2,5,6,4,5,6,2,5]\nprint(\"日 雨 蒸発散 土壌水分 灌水目安\")\nfor day,(r,e) in enumerate(zip(rain,evap),1):\n    moisture = max(0, min(capacity, moisture+r-e))\n    need = max(0, 60-moisture)\n    print(f\"{day:2d}日 {r:2d}mm {e}mm {moisture:5.0f}mm {need:4.0f}mm \" + \"#\"*int(moisture/3))\nprint(\"1mmは1m²あたり1Lです。目標60mmを下回る分が灌水の目安です\")\n"
   },
   {
    "name": "蒸発散量の簡易推定計算機",
    "code": "# 簡易モデル：気温・湿度・風・日射の近似式による学習用計算です\nimport math\ndef et(temp, rh, wind, solar):\n    es = 0.611*math.exp(17.27*temp/(temp+237.3))  # 飽和水蒸気圧kPa\n    vpd = es*(1-rh/100)\n    return 0.35*solar/10 + 0.9*vpd*(0.6+0.25*wind)\nprint(\"条件              蒸発散量mm/日\")\nfor label,args in [(\"涼しく湿った日\",(18,80,1,12)),(\"普通の春の日\",(22,60,2,18)),(\"暑く乾燥した日\",(32,35,3,25)),(\"暑く風の強い日\",(32,35,6,25))]:\n    v = et(*args)\n    print(f\"{label:<14} {v:.2f} \" + \"#\"*int(v*6))\nprint(\"観察：乾燥と風が強いほど水は失われやすくなります\")\n"
   },
   {
    "name": "雨水タンクの貯水量シミュレーション",
    "code": "# 簡易モデル：屋根面積と使用量固定の学習用計算で、現実の予測ではありません\ntank, cap, roof, use = 200.0, 1000.0, 60.0, 90.0\nrain_mm = [0,5,0,0,18,2,0,0,0,30,4,0,0,8]\nprint(f\"タンク容量{cap:.0f}L 屋根{roof:.0f}m² 1日の使用{use:.0f}L\")\nfor day, r in enumerate(rain_mm,1):\n    inflow = r*roof*0.85\n    tank = min(cap, tank+inflow)\n    used = min(tank, use); tank -= used\n    print(f\"{day:2d}日目 雨{r:2d}mm 流入{inflow:5.0f}L 貯水{tank:5.0f}L \" + \"#\"*int(tank/30))\nprint(\"観察：大雨でも容量を超えた分はあふれます\")\n"
   },
   {
    "name": "太陽高度の季節変化計算",
    "code": "# 簡易モデル：緯度と赤緯の近似による学習用計算で、現実の予測ではありません\nimport math\nlat = 36.8\nprint(f\"緯度{lat}度 正午の太陽高度\")\nfor month in range(1,13):\n    decl = -23.44*math.cos(math.radians(360/365*(month*30+10)))\n    alt = 90 - abs(lat-decl)\n    print(f\"{month:2d}月 赤緯{decl:+6.1f}度 高度{alt:5.1f}度 \" + \"#\"*int(alt/2))\nprint(\"観察：夏至付近で最も高く、冬至付近で最も低くなります\")\n"
   },
   {
    "name": "積算温度（度日）で発芽時期を見積もる",
    "code": "# 簡易モデル：基準温度以上の積算だけの学習用計算で、現実の予測ではありません\ntemps = [12,13,11,15,16,18,17,19,21,20,22,23,21,24,25]\nbase, target, total = 10.0, 120.0, 0.0\nprint(f\"基準温度{base}℃ 目標積算{target}度日\")\nfor day,t in enumerate(temps,1):\n    total += max(0,t-base)\n    mark = \" ←到達\" if total>=target and total-max(0,t-base)<target else \"\"\n    print(f\"{day:2d}日目 平均{t}℃ 積算{total:5.0f}度日{mark} \" + \"#\"*int(total/4))\nprint(\"品種や土壌水分で変わるため、観察と合わせて使います\")\n"
   },
   {
    "name": "肥料の必要量NPK計算機",
    "code": "# 簡易モデル：成分表示からの換算の学習用計算で、施肥の指示ではありません\narea_a = 10.0  # 10アール\ntargets = {\"窒素N\":8.0, \"リン酸P\":6.0, \"カリK\":7.0}  # kg/10a の作例\nfertilizer = {\"窒素N\":14, \"リン酸P\":14, \"カリK\":14}  # 化成肥料の成分%\nprint(f\"面積{area_a}a 化成肥料14-14-14を使う場合\")\nfor name, need in targets.items():\n    kg = need/(fertilizer[name]/100)\n    print(f\"{name} 目標{need:.0f}kg → 肥料{kg:.1f}kg \" + \"#\"*int(kg))\nprint(\"最も多く必要な成分に合わせると他が過剰になる場合があります\")\nprint(\"実際の施肥は土壌診断と地域の基準に従ってください\")\n"
   },
   {
    "name": "播種量と株間・条間の計算",
    "code": "# 簡易モデル：発芽率一定の学習用計算で、現実の予測ではありません\narea_m2, row_cm, plant_cm = 100.0, 60, 30\nplants = area_m2/((row_cm/100)*(plant_cm/100))\nprint(f\"面積{area_m2}m² 条間{row_cm}cm 株間{plant_cm}cm\")\nprint(f\"株数 約{plants:.0f}株\")\nfor germ in [70,80,90,95]:\n    seeds = plants/(germ/100)\n    print(f\"発芽率{germ}%なら種子{seeds:.0f}粒 \" + \"#\"*int(seeds/20))\nprint(\"千粒重が分かれば粒数を重さに換算できます\")\n"
   },
   {
    "name": "樹木の材積と炭素固定量の推定",
    "code": "# 簡易モデル：円柱近似と係数による学習用計算で、現実の予測ではありません\nimport math\nprint(\"胸高直径 樹高 幹材積 炭素量 CO2換算\")\nfor dbh_cm, height in [(20,12),(30,16),(40,20),(60,26)]:\n    vol = math.pi*(dbh_cm/200)**2*height*0.45  # 形状係数\n    carbon = vol*450*0.5  # 密度450kg/m³、炭素率50%の作例\n    print(f\"{dbh_cm:3d}cm {height:3d}m {vol:.2f}m³ {carbon:.0f}kg {carbon*44/12:.0f}kg \" + \"#\"*int(carbon/10))\nprint(\"樹種・部位で係数が変わるため、あくまで目安です\")\n"
   },
   {
    "name": "河川流量をマニング式で求める",
    "code": "# 簡易モデル：等流近似の学習用計算で、洪水の予測ではありません\nwidth, depth, slope, n = 8.0, 1.2, 0.001, 0.035\narea = width*depth\nradius = area/(width+2*depth)\nvel = (1/n)*radius**(2/3)*slope**0.5\nprint(f\"幅{width}m 水深{depth}m 勾配{slope} 粗度係数{n}\")\nprint(f\"断面積{area:.1f}m² 径深{radius:.2f}m 平均流速{vel:.2f}m/s\")\nprint(f\"流量 約{area*vel:.1f}m³/s\")\nfor d in [0.5,1.0,1.5,2.0,2.5]:\n    a=width*d; r=a/(width+2*d); v=(1/n)*r**(2/3)*slope**0.5\n    print(f\"水深{d:.1f}m 流量{a*v:6.1f}m³/s \" + \"#\"*int(a*v))\n"
   },
   {
    "name": "湖の水温成層と混合の推移",
    "code": "# 簡易モデル：3層の熱交換だけの学習用で、現実の予測ではありません\nlayers = [24.0, 16.0, 8.0]  # 表層・中層・深層\nnames = [\"表層\",\"中層\",\"深層\"]\nfor week in range(11):\n    if week % 2 == 0:\n        print(f\"{week}週 \" + \" \".join(f\"{n}{t:.1f}℃\" for n,t in zip(names,layers)))\n    air = 24 - week*1.6  # 秋に向けて冷える作例\n    layers[0] += (air-layers[0])*0.35\n    mix = 0.25 if abs(layers[0]-layers[1]) < 2 else 0.03\n    d = (layers[0]-layers[1])*mix; layers[0]-=d; layers[1]+=d\n    d2 = (layers[1]-layers[2])*0.02; layers[1]-=d2; layers[2]+=d2\nprint(\"観察：表層が冷えて密度差が消えると混合が進みます\")\n"
   },
   {
    "name": "潮位の目安と干満間隔の計算",
    "code": "# 簡易モデル：半日周潮の近似による学習用計算で、潮汐の予測ではありません\nimport math\nmean_level, amplitude, period = 1.4, 1.1, 12.42\nprint(f\"平均潮位{mean_level}m 振幅{amplitude}m 周期{period}時間\")\nfor hour in range(0, 25, 2):\n    h = mean_level + amplitude*math.sin(2*math.pi*hour/period)\n    print(f\"{hour:2d}時 潮位{h:.2f}m \" + \"#\"*int(h*12))\nprint(f\"満潮から干潮までは約{period/2:.1f}時間、潮位差は約{2*amplitude:.1f}mです\")\nprint(\"実際の潮位は気象庁などの公式情報を確認してください\")\n"
   },
   {
    "name": "雪解けを度日法で見積もる",
    "code": "# 簡易モデル：気温比例の融雪だけの学習用計算で、現実の予測ではありません\nsnow_mm = 180.0  # 雪の水当量\ntemps = [-2,0,3,5,7,6,9,11,8,12,10,13]\nfactor = 3.5  # mm/(℃・日) の作例\nprint(f\"初期の雪水量{snow_mm}mm 融雪係数{factor}\")\nfor day,t in enumerate(temps,1):\n    melt = min(snow_mm, max(0,t)*factor)\n    snow_mm -= melt\n    print(f\"{day:2d}日目 {t:3d}℃ 融解{melt:4.0f}mm 残り{snow_mm:5.0f}mm \" + \"#\"*int(snow_mm/6))\n    if snow_mm <= 0:\n        print(\"雪が消えました\"); break\n"
   },
   {
    "name": "山火事延焼のセルオートマトン",
    "code": "# 簡易モデル：風向きで確率が変わる学習用で、災害の予測ではありません\nimport random\nrandom.seed(11)\nn=17; grid=[[0]*n for _ in range(n)]; grid[8][3]=1  # 0未燃 1燃焼 2燃え跡\nfor step in range(14):\n    nxt=[row[:] for row in grid]\n    for y in range(n):\n        for x in range(n):\n            if grid[y][x]==1:\n                nxt[y][x]=2\n                for dy,dx,p in [(0,1,0.75),(0,-1,0.15),(1,0,0.4),(-1,0,0.4)]:\n                    yy,xx=y+dy,x+dx\n                    if 0<=yy<n and 0<=xx<n and grid[yy][xx]==0 and random.random()<p:\n                        nxt[yy][xx]=1\n    grid=nxt\nfor row in grid:\n    print(\"\".join({0:\"・\",1:\"炎\",2:\"■\"}[c] for c in row))\nprint(\"風下（右）へ速く広がる形を観察してください\")\n"
   },
   {
    "name": "外来種の拡散と防除効果の比較",
    "code": "# 簡易モデル：格子拡散と除去率だけの学習用で、現実の予測ではありません\nimport random\ndef run(remove_rate, seed):\n    random.seed(seed); n=15\n    g=[[0]*n for _ in range(n)]; g[7][7]=1\n    for _ in range(18):\n        nxt=[r[:] for r in g]\n        for y in range(n):\n            for x in range(n):\n                if g[y][x] and random.random()<remove_rate: nxt[y][x]=0\n                elif not g[y][x]:\n                    nb=sum(g[yy][xx] for yy,xx in [(y-1,x),(y+1,x),(y,x-1),(y,x+1)] if 0<=yy<n and 0<=xx<n)\n                    if nb and random.random()<0.22*nb: nxt[y][x]=1\n        g=nxt\n    return sum(sum(r) for r in g)\nfor rate in [0.0,0.05,0.1,0.2,0.3]:\n    avg=sum(run(rate,s) for s in range(8))/8\n    print(f\"毎期の除去率{rate*100:.0f}% 占有セル平均{avg:.0f} \" + \"#\"*int(avg/3))\n"
   },
   {
    "name": "持続可能な漁獲量MSYの計算",
    "code": "# 簡易モデル：余剰生産モデルによる学習用計算で、資源の予測ではありません\nr, capacity = 0.25, 1000.0\nmsy = r*capacity/4\nprint(f\"増殖率{r} 環境収容力{capacity:.0f} 最大持続生産量MSY 約{msy:.0f}/年\")\nprint(\"資源量 その資源量での余剰生産\")\nfor stock in [200,300,400,500,600,800]:\n    surplus = r*stock*(1-stock/capacity)\n    print(f\"{stock:4d} {surplus:6.1f} \" + \"#\"*int(surplus))\nprint(\"資源量が収容力の半分のとき余剰生産は最大になります\")\n"
   },
   {
    "name": "動物図鑑：基礎代謝クライバー法則の比較",
    "code": "# 簡易モデル：図鑑データは作例の近似・目安で、現実の予測ではありません\nanimals = [(\"ハツカネズミ\",0.02),(\"ネコ\",4),(\"イヌ\",15),(\"人間\",70),(\"ウマ\",500),(\"ゾウ\",4000)]\nprint(\"動物 体重 基礎代謝の目安 体重1kgあたり\")\nfor name, kg in animals:\n    bmr_w = 3.4*kg**0.75\n    print(f\"{name:<12} {kg:g}kg {bmr_w:7.1f}W {bmr_w/kg:.2f}W/kg \" + \"#\"*int(bmr_w/20))\nprint(\"観察：大きい動物ほど体重あたりの代謝は小さくなります\")\nprint(\"注記：内蔵データは近似・目安の作例です\")\n"
   },
   {
    "name": "動物図鑑：鳥の翼面荷重と失速速度",
    "code": "# 簡易モデル：図鑑データは作例の近似・目安で、現実の予測ではありません\nimport math\nbirds = [(\"ツバメ\",0.02,0.03),(\"ハト\",0.35,0.06),(\"カラス\",0.5,0.09),(\"アホウドリ\",9,0.62),(\"コンドル\",12,1.0)]\nrho, cl = 1.225, 1.4\nprint(\"鳥 体重 翼面積 翼面荷重 失速速度の目安\")\nfor name, kg, area in birds:\n    loading = kg*9.81/area\n    stall = math.sqrt(2*loading/(rho*cl))*3.6\n    print(f\"{name:<10} {kg:g}kg {area:.2f}m² {loading:6.1f}N/m² {stall:4.0f}km/h \" + \"#\"*int(stall))\nprint(\"注記：内蔵データは近似・目安の作例です\")\n"
   },
   {
    "name": "堆肥・落葉の分解期間推定計算",
    "code": "# 簡易モデル：指数分解の学習用計算で、現実の予測ではありません\nimport math\nprint(\"分解速度係数 残存10%までの月数 半減月数\")\nfor k in [0.05,0.10,0.16,0.25,0.40]:\n    t10 = -math.log(0.10)/k\n    half = math.log(2)/k\n    print(f\"k={k:.2f}/月 {t10:5.1f}か月 {half:4.1f}か月 \" + \"#\"*int(t10))\nprint(\"温度・水分・細かさで分解速度は大きく変わります\")\n"
   },
   {
    "name": "動物図鑑：海獣の潜水時間と酸素貯蔵",
    "code": "# 簡易モデル：図鑑データは作例の近似・目安で、現実の予測ではありません\nanimals = [(\"アザラシ\",120,18,10),(\"イルカ\",200,10,6),(\"マッコウクジラ\",40000,60,45),(\"ペンギン\",30,3,6),(\"人間(素潜り)\",70,0.8,2)]\nprint(\"動物 体重 酸素貯蔵の目安 潜水時間の目安 消費速度\")\nfor name, kg, oxygen_l, minutes in animals:\n    rate = oxygen_l/minutes\n    print(f\"{name:<14} {kg:g}kg {oxygen_l:g}L {minutes:g}分 {rate:.2f}L/分 \" + \"#\"*int(minutes))\nprint(\"観察：酸素を多く蓄え、消費を抑えるほど長く潜れます\")\nprint(\"注記：内蔵データは近似・目安の作例です\")\n"
   }
  ]
 },
 "py60": {
  "label": "シミュレーション・計算：経済・社会",
  "items": [
   {
    "name": "複利の積立将来価値計算機",
    "code": "# 簡易モデル：利率一定の学習用計算で、運用成果の予測ではありません\nmonthly, annual_rate, years = 30000, 0.03, 20\nbalance = 0.0; paid = 0\nfor month in range(1, years*12+1):\n    balance = balance*(1+annual_rate/12) + monthly; paid += monthly\n    if month % 60 == 0:\n        print(f\"{month//12:2d}年 積立元本{paid/10000:6.0f}万円 残高{balance/10000:6.1f}万円 \" + \"#\"*int(balance/500000))\nprint(f\"運用益の目安 {(balance-paid)/10000:.1f}万円（税・手数料なし）\")\n"
   },
   {
    "name": "住宅ローン返済額と残高の表",
    "code": "# 簡易モデル：元利均等・金利固定の学習用計算で、審査や金利の予測ではありません\nprincipal, annual, years = 30000000, 0.012, 35\nr = annual/12; n = years*12\npay = principal*r/(1-(1+r)**-n)\nbalance = principal\nprint(f\"借入{principal/10000:.0f}万円 年利{annual*100:.1f}% {years}年 毎月{pay:,.0f}円\")\nfor year in range(1, years+1):\n    for _ in range(12):\n        balance -= pay - balance*r\n    if year % 5 == 0 or year == years:\n        print(f\"{year:2d}年後 残高{max(balance,0)/10000:7.0f}万円 \" + \"#\"*int(max(balance,0)/1000000))\nprint(f\"総返済額の目安 {pay*n/10000:.0f}万円\")\n"
   },
   {
    "name": "投資の正味現在価値NPV計算",
    "code": "# 簡易モデル：割引率一定の学習用計算で、投資判断の予測ではありません\ncashflows = [-500, 120, 150, 180, 200, 220]\nfor rate in [0.0, 0.03, 0.05, 0.08, 0.12]:\n    npv = sum(cf/(1+rate)**t for t,cf in enumerate(cashflows))\n    print(f\"割引率{rate*100:4.0f}% NPV{npv:+7.1f}万円 \" + \"#\"*int(max(npv,0)/10))\nprint(\"キャッシュフロー(万円):\", cashflows)\nprint(\"観察：割引率が高いほど将来のお金の現在価値は下がります\")\nprint('NPVが正なら割引率を上回る収益の目安になります')\nprint('キャッシュフローの見積もり誤差にも注意してください')\nprint('回収期間と合わせて判断するのが実務的です')\n"
   },
   {
    "name": "損益分岐点の販売数量計算",
    "code": "# 簡易モデル：単価と変動費一定の学習用計算で、経営の予測ではありません\nfixed, price, variable = 1200000, 2500, 1400\nmargin = price-variable\nbreakeven = fixed/margin\nprint(f\"固定費{fixed:,}円 単価{price}円 変動費{variable}円 限界利益{margin}円\")\nprint(f\"損益分岐点 約{breakeven:.0f}個 売上{breakeven*price:,.0f}円\")\nfor qty in [500,800,1000,1091,1300,1600,2000]:\n    profit = qty*margin-fixed\n    print(f\"{qty:4d}個 利益{profit:+9,.0f}円 \" + \"#\"*int(max(profit,0)/50000))\n"
   },
   {
    "name": "在庫の経済的発注量EOQ計算",
    "code": "# 簡易モデル：需要一定の学習用計算で、現実の予測ではありません\nimport math\ndemand, order_cost, hold_cost = 12000, 8000, 240\neoq = math.sqrt(2*demand*order_cost/hold_cost)\nprint(f\"年間需要{demand}個 発注費{order_cost}円 保管費{hold_cost}円/個・年\")\nprint(f\"経済的発注量 約{eoq:.0f}個 発注回数 年{demand/eoq:.1f}回\")\nfor q in [200,400,600,894,1200,2000]:\n    total = demand/q*order_cost + q/2*hold_cost\n    print(f\"発注量{q:4d}個 年間費用{total:9,.0f}円 \" + \"#\"*int(total/20000))\n"
   },
   {
    "name": "待ち行列M/M/1の平均待ち時間",
    "code": "# 簡易モデル：到着とサービスが指数分布の学習用計算で、現実の予測ではありません\nmu = 30.0\nprint(f\"処理能力{mu:.0f}人/時\")\nfor lam in [10,15,20,24,27,29]:\n    rho = lam/mu\n    wait_min = rho/(mu-lam)*60\n    queue = rho*rho/(1-rho)\n    print(f\"到着{lam:2d}人/時 利用率{rho*100:4.0f}% 平均待ち{wait_min:6.1f}分 平均行列{queue:.1f}人 \" + \"#\"*int(wait_min))\nprint(\"観察：利用率が100%に近づくと待ち時間は急増します\")\n"
   },
   {
    "name": "家計予算の配分と貯蓄率診断",
    "code": "# 簡易モデル：作例の家計による学習用計算で、家計の予測ではありません\nincome = 420000\nitems = {\"住居\":95000,\"食費\":72000,\"水道光熱\":18000,\"通信\":12000,\"交通\":15000,\"保険\":16000,\"娯楽\":30000,\"その他\":42000}\nspent = sum(items.values()); saving = income-spent\nfor name, amount in items.items():\n    print(f\"{name:<6} {amount:6,}円 {amount/income*100:4.1f}% \" + \"#\"*int(amount/4000))\nprint(f\"支出合計{spent:,}円 貯蓄{saving:,}円 貯蓄率{saving/income*100:.1f}%\")\nprint(\"固定費を下げると毎月の貯蓄率が安定して上がります\")\n"
   },
   {
    "name": "税・割引・ポイント込み実質価格計算",
    "code": "# 簡易モデル：作例の価格条件による学習用計算です\nprice = 19800\nprint(f\"表示価格{price:,}円（税込作例）\")\nfor label, discount, point_rate in [(\"通常\",0,0.01),(\"10%引き\",0.10,0.01),(\"20%引き+5%還元\",0.20,0.05),(\"半額+1%還元\",0.50,0.01)]:\n    paid = price*(1-discount)\n    points = paid*point_rate\n    print(f\"{label:<14} 支払{paid:7,.0f}円 ポイント{points:5.0f}円分 実質{paid-points:7,.0f}円\")\ntax_excluded = price/1.10\nprint(f\"税込{price:,}円の税抜価格は約{tax_excluded:,.0f}円、消費税分約{price-tax_excluded:,.0f}円\")\n"
   },
   {
    "name": "議席配分のドント方式計算",
    "code": "# 簡易モデル：作例の得票による配分計算の学習用です\nvotes = {\"A党\":52000,\"B党\":34000,\"C党\":18000,\"D党\":9000}\nseats_total = 10\nseats = {k:0 for k in votes}\nfor _ in range(seats_total):\n    winner = max(votes, key=lambda k: votes[k]/(seats[k]+1))\n    seats[winner] += 1\nfor party in votes:\n    print(f\"{party} 得票{votes[party]:,} 議席{seats[party]} \" + \"■\"*seats[party])\nprint(f\"合計議席{sum(seats.values())} 得票率と議席率の違いを比べてください\")\n"
   },
   {
    "name": "所得分布のジニ係数計算",
    "code": "# 簡易モデル：作例の所得分布による学習用計算です\ndef gini(incomes):\n    xs = sorted(incomes); n=len(xs); total=sum(xs)\n    return (2*sum((i+1)*x for i,x in enumerate(xs)))/(n*total) - (n+1)/n\nsamples = {\"全員同じ\":[400]*10,\"やや差がある\":[250,300,320,350,380,400,430,470,520,600],\"差が大きい\":[120,150,180,200,250,300,400,600,1000,2500]}\nfor name, data in samples.items():\n    g = gini(data)\n    print(f\"{name:<12} 平均{sum(data)/len(data):6.0f}万円 ジニ係数{g:.3f} \" + \"#\"*int(g*50))\nprint(\"0に近いほど平等、1に近いほど格差が大きい指標です\")\n"
   },
   {
    "name": "物価指数CPIをバスケットで計算",
    "code": "# 簡易モデル：作例の買い物かごによる学習用計算で、物価の予測ではありません\nbasket = [(\"米5kg\",1,2200,2600),(\"牛乳\",8,220,240),(\"卵\",4,240,300),(\"電気料金\",1,6500,7200),(\"家賃\",1,70000,70000)]\nbase = sum(q*p0 for _,q,p0,p1 in basket)\nnow = sum(q*p1 for _,q,p0,p1 in basket)\nfor name,q,p0,p1 in basket:\n    print(f\"{name:<6} {p0:,}円→{p1:,}円 変化{(p1/p0-1)*100:+.1f}% 寄与{(q*(p1-p0))/base*100:+.2f}pt\")\nprint(f\"バスケット合計 {base:,}円→{now:,}円 指数{now/base*100:.1f} 上昇率{(now/base-1)*100:.1f}%\")\nprint('支出割合が大きい品目ほど指数への影響が大きくなります')\nprint('品質変化の調整は実際の統計では別に行われます')\nprint('自分の家計のバスケットでも同じ計算ができます')\n"
   },
   {
    "name": "プロジェクトのクリティカルパス計算",
    "code": "# 簡易モデル：作業依存関係が固定の学習用計算で、工期の予測ではありません\ntasks = {\"設計\":(5,[]),\"部品調達\":(8,[\"設計\"]),\"試作\":(6,[\"部品調達\"]),\"文書作成\":(4,[\"設計\"]),\"試験\":(5,[\"試作\"]),\"出荷準備\":(2,[\"試験\",\"文書作成\"])}\nfinish = {}\nfor name,(days,deps) in tasks.items():\n    start = max([finish[d] for d in deps], default=0)\n    finish[name] = start+days\n    print(f\"{name:<6} {start:2d}日目開始 {finish[name]:2d}日目終了 \" + \" \"*start + \"#\"*days)\nprint(f\"全体の最短工期は{max(finish.values())}日です\")\nprint(\"遅れると全体が遅れる作業の連なりがクリティカルパスです\")\n"
   },
   {
    "name": "保険のリスクプールと大数の法則",
    "code": "# 簡易モデル：事故確率一定の学習用で、保険料の予測ではありません\nimport random\nrandom.seed(5)\nprob, loss = 0.02, 1000000\nfor members in [10,50,100,500,2000,10000]:\n    trials = []\n    for _ in range(60):\n        claims = sum(1 for _ in range(members) if random.random()<prob)\n        trials.append(claims*loss/members)\n    avg = sum(trials)/len(trials)\n    spread = max(trials)-min(trials)\n    print(f\"加入者{members:5d}人 1人あたり平均給付{avg:7,.0f}円 ばらつき幅{spread:7,.0f}円\")\nprint(f\"理論上の期待給付は1人{prob*loss:,.0f}円です\")\n"
   },
   {
    "name": "年齢別人口コーホート推移",
    "code": "# 簡易モデル：出生・死亡率固定の学習用で、人口の予測ではありません\npop = [180,220,240,210,90]\nlabels = [\"0-19歳\",\"20-39歳\",\"40-59歳\",\"60-79歳\",\"80歳+\"]\nfor decade in range(6):\n    total=sum(pop)\n    print(f\"{decade*10}年後 合計{total:.0f}万人 高齢化率{(pop[3]+pop[4])/total*100:.1f}% \" + \" \".join(f\"{l}{p:.0f}\" for l,p in zip(labels,pop)))\n    births = pop[1]*0.32\n    pop = [births, pop[0]*0.99, pop[1]*0.985, pop[2]*0.92, pop[3]*0.55+pop[4]*0.35]\n"
   },
   {
    "name": "地域医療図鑑：施設までの距離と移動時間",
    "code": "# 簡易モデル：架空の作例・参考例です。実在施設の評価や医療判断ではありません\nimport math\nhome = (0.0, 0.0)\nfacilities = [(\"あおぞら医院(架空)\",1.2,0.8),(\"ひまわり病院(架空)\",-2.5,1.5),(\"さくら診療所(架空)\",3.0,-2.0),(\"みどり総合病院(架空)\",-4.0,-3.5)]\nprint(\"施設名 直線距離 徒歩時間 車時間（作例）\")\nfor name,x,y in facilities:\n    dist = math.hypot(x-home[0], y-home[1])\n    print(f\"{name:<16} {dist:.1f}km 徒歩{dist/4*60:.0f}分 車{dist/30*60:.0f}分 \" + \"#\"*int(dist*4))\nprint(\"注記：架空の作例・参考例です。実際の距離・時間・受診先は公式情報で確認してください\")\n"
   },
   {
    "name": "地域医療図鑑：診療科カバー率の集計",
    "code": "# 簡易モデル：架空の作例・参考例です。実在施設の評価や医療判断ではありません\nfacilities = {\"あおぞら医院(架空)\":{\"内科\",\"小児科\"},\"ひまわり病院(架空)\":{\"内科\",\"外科\",\"整形外科\"},\"さくら診療所(架空)\":{\"皮膚科\",\"眼科\"},\"みどり総合病院(架空)\":{\"内科\",\"外科\",\"産婦人科\",\"小児科\"}}\nall_depts = set().union(*facilities.values())\ntarget = {\"内科\",\"小児科\",\"外科\",\"整形外科\",\"皮膚科\",\"眼科\",\"産婦人科\",\"耳鼻科\"}\nprint(f\"地域全体でそろう診療科 {len(all_depts)}/{len(target)}科 カバー率{len(all_depts&target)/len(target)*100:.0f}%\")\nfor dept in sorted(target):\n    count = sum(dept in depts for depts in facilities.values())\n    print(f\"{dept:<6} 対応施設{count}件 \" + \"■\"*count)\nprint(\"注記：架空の作例・参考例です。診療科の有無は実際の公式情報で確認してください\")\n"
   },
   {
    "name": "地域医療図鑑：人口あたり施設数の集計",
    "code": "# 簡易モデル：架空の作例・参考例です。実在地域の評価や医療判断ではありません\nareas = [(\"北地区(架空)\",42000,18,6),(\"中央地区(架空)\",85000,32,9),(\"南地区(架空)\",26000,9,3),(\"西地区(架空)\",15000,4,1)]\nprint(\"地区 人口 診療所数 薬局数 人口1万人あたり診療所\")\nfor name,pop,clinics,pharmacies in areas:\n    per = clinics/pop*10000\n    print(f\"{name:<12} {pop:,}人 {clinics}件 {pharmacies}件 {per:.2f}件 \" + \"#\"*int(per*8))\ntotal_pop = sum(a[1] for a in areas); total_clinics = sum(a[2] for a in areas)\nprint(f\"全体 人口{total_pop:,}人 診療所{total_clinics}件 1万人あたり{total_clinics/total_pop*10000:.2f}件\")\nprint(\"注記：架空の作例・参考例です。施設数だけで医療の質は分かりません\")\n"
   },
   {
    "name": "地域医療図鑑：待ち時間シミュレーション",
    "code": "# 簡易モデル：架空の作例・参考例です。実在施設の評価や医療判断ではありません\nimport random\nrandom.seed(43)\nfor doctors in [1,2,3]:\n    clock = 0.0; waits = []\n    available = [0.0]*doctors\n    arrival = 0.0\n    for _ in range(120):\n        arrival += random.expovariate(1/6)\n        idx = min(range(doctors), key=lambda i: available[i])\n        start = max(arrival, available[idx])\n        waits.append(start-arrival)\n        available[idx] = start + random.gauss(12,3)\n    avg = sum(waits)/len(waits)\n    print(f\"診察室{doctors}室 平均待ち時間{avg:.1f}分 最大{max(waits):.0f}分 \" + \"#\"*int(avg))\nprint(\"注記：架空の作例・参考例です。実際の待ち時間は施設や時間帯で変わります\")\n"
   },
   {
    "name": "地域医療図鑑：救急搬送時間の簡易モデル",
    "code": "# 簡易モデル：架空の作例・参考例です。実在地域の評価や医療判断ではありません\nimport random\nrandom.seed(47)\ntotals = []\nfor _ in range(5000):\n    response = random.gauss(8,2)\n    scene = random.gauss(12,4)\n    transport = random.gauss(18,6)\n    totals.append(max(response,1)+max(scene,3)+max(transport,3))\ntotals.sort()\nprint(\"覚知から病院到着までの合計時間（分）の分布（架空の作例）\")\nfor q in [50,80,90,95,99]:\n    v = totals[int(len(totals)*q/100)]\n    print(f\"{q:2d}%点 {v:.0f}分 \" + \"#\"*int(v))\nprint(\"注記：架空の作例・参考例です。緊急時は119番など公式の案内に従ってください\")\n"
   },
   {
    "name": "【予想の仕組み】株価ランダムウォークの分布",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport random, math\nrandom.seed(21)\npaths = []\nfor _ in range(3000):\n    price = 100.0\n    for _ in range(60):\n        price *= math.exp(random.gauss(0.0003, 0.015))\n    paths.append(price)\npaths.sort()\nprint(\"現在100、60日後の価格分布（作例）\")\nfor q in [5,25,50,75,95]:\n    v = paths[int(len(paths)*q/100)]\n    print(f\"{q:2d}%点 {v:6.1f} \" + \"#\"*int(v/3))\nprint(f\"100を上回る割合 {sum(p>100 for p in paths)/len(paths)*100:.1f}%\")\nprint(\"注記：的中保証なし・参考例・作例データ。実際の株価予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】競走レースの勝率推定",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport random\nrandom.seed(4)\nrunners = [(\"A号\",92),(\"B号\",90),(\"C号\",88),(\"D号\",85),(\"E号\",82),(\"F号\",79)]\nwins = {name:0 for name,_ in runners}\nfor _ in range(10000):\n    scores = [(name, ability+random.gauss(0,4)) for name,ability in runners]\n    wins[max(scores,key=lambda x:x[1])[0]] += 1\nfor name,ability in runners:\n    p = wins[name]/10000\n    print(f\"{name} 能力{ability} 勝率の推定{p*100:4.1f}% \" + \"#\"*int(p*80))\nprint(\"注記：的中保証なし・参考例・作例データ。実際のレース予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】選挙得票率のモンテカルロ推定",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport random\nrandom.seed(8)\nsupport, sample_n = 0.52, 800\nwins = 0; shares = []\nfor _ in range(5000):\n    votes = sum(1 for _ in range(sample_n) if random.random()<support)\n    share = votes/sample_n; shares.append(share)\n    if share > 0.5:\n        wins += 1\nshares.sort()\nprint(f\"真の支持率{support*100:.0f}%を仮定し、{sample_n}人調査を5000回再現（作例）\")\nprint(f\"調査で過半数になる割合 {wins/5000*100:.1f}%\")\nprint(f\"得票率推定の90%区間 {shares[250]*100:.1f}%〜{shares[4750]*100:.1f}%\")\nprint(\"注記：的中保証なし・参考例・作例データ。実際の選挙予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】Eloレーティングで勝率推定",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\ndef win_prob(rating_a, rating_b):\n    return 1/(1+10**((rating_b-rating_a)/400))\nbase = 1500\nprint(f\"自分のレーティング{base}、相手との差と勝率の推定\")\nfor diff in [-400,-200,-100,0,100,200,400]:\n    p = win_prob(base+diff, base)\n    print(f\"差{diff:+4d} 勝率{p*100:5.1f}% \" + \"#\"*int(p*50))\nprint(\"注記：的中保証なし・参考例・作例データ。実際の試合予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】月間売上のモンテカルロ分布",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport random\nrandom.seed(13)\nresults = []\nfor _ in range(5000):\n    customers = max(0, random.gauss(4200, 450))\n    spend = max(0, random.gauss(2800, 350))\n    results.append(customers*spend/10000)\nresults.sort()\nprint(\"月間売上（万円）の分布（客数と客単価の作例）\")\nfor q in [5,25,50,75,95]:\n    v = results[int(len(results)*q/100)]\n    print(f\"{q:2d}%点 {v:7.0f}万円 \" + \"#\"*int(v/40))\nprint(f\"1000万円を超える割合 {sum(v>1000 for v in results)/len(results)*100:.1f}%\")\nprint(\"注記：的中保証なし・参考例・作例データ。実際の売上予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】来客数のポアソン分布と品切れ確率",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport math\nlam = 18.0\nstock = 24\nprobs = [math.exp(-lam)*lam**k/math.factorial(k) for k in range(41)]\nprint(f\"平均来客数{lam:.0f}人/日 在庫{stock}個\")\nfor k in range(8, 33, 4):\n    print(f\"来客{k:2d}人の確率{probs[k]*100:4.1f}% \" + \"#\"*int(probs[k]*300))\nshortage = sum(probs[stock+1:])\nprint(f\"品切れになる確率 約{shortage*100:.1f}%\")\nprint(\"注記：的中保証なし・参考例・作例データ。実際の来客予想ではありません\")\n"
   }
  ]
 },
 "py61": {
  "label": "シミュレーション・計算：化学・天文",
  "items": [
   {
    "name": "溶液の希釈C1V1=C2V2計算機",
    "code": "# 簡易モデル：濃度換算の学習用計算で、実験手順の指示ではありません\nstock_mol, target_mol, target_ml = 6.0, 0.50, 500.0\nneed_ml = target_mol*target_ml/stock_mol\nprint(f\"原液{stock_mol}mol/Lから{target_mol}mol/Lを{target_ml:.0f}mL作る作例\")\nprint(f\"必要な原液 {need_ml:.1f}mL、溶媒で{target_ml:.0f}mLまで薄めます\")\nfor target in [0.1,0.25,0.5,1.0,2.0]:\n    v = target*target_ml/stock_mol\n    print(f\"目標{target:.2f}mol/L → 原液{v:6.1f}mL \" + \"#\"*int(v/5))\nprint(\"実際の調製は安全データと手順書に従ってください\")\n"
   },
   {
    "name": "強酸と強塩基を混ぜたpH計算",
    "code": "# 簡易モデル：完全電離の学習用計算で、現実の予測ではありません\nimport math\nacid_ml, acid_m = 100.0, 0.10\nprint(f\"塩酸{acid_ml:.0f}mL {acid_m}mol/Lに水酸化ナトリウム0.10mol/Lを加える作例\")\nfor base_ml in [0,50,90,99,100,101,110,150]:\n    h_mol = acid_ml*acid_m/1000; oh_mol = base_ml*0.10/1000\n    total_l = (acid_ml+base_ml)/1000\n    excess = (h_mol-oh_mol)/total_l\n    if abs(excess) < 1e-9:\n        ph = 7.0\n    elif excess > 0:\n        ph = -math.log10(excess)\n    else:\n        ph = 14 + math.log10(-excess)\n    print(f\"塩基{base_ml:3d}mL pH{ph:5.2f} \" + \"#\"*int(ph*3))\nprint(\"観察：中和点付近でpHが急に変わります\")\n"
   },
   {
    "name": "緩衝液のpHヘンダーソン式計算",
    "code": "# 簡易モデル：近似式による学習用計算で、現実の予測ではありません\nimport math\npka = 4.76\nprint(f\"酢酸緩衝液 pKa={pka} 塩基/酸の比とpH\")\nfor ratio in [0.1,0.25,0.5,1,2,4,10]:\n    ph = pka + math.log10(ratio)\n    print(f\"比{ratio:5.2f} pH{ph:.2f} \" + \"#\"*int(ph*6))\nprint(\"観察：比が1のときpHはpKaと等しくなります\")\nprint(\"少量の酸・塩基を加えてもpHが変わりにくいのが緩衝作用です\")\n"
   },
   {
    "name": "アレニウス式で反応速度の温度依存",
    "code": "# 簡易モデル：活性化エネルギー一定の学習用計算で、現実の予測ではありません\nimport math\nea, r_gas = 75000, 8.314\nbase_temp = 298.15\nprint(\"温度 反応速度（25℃を1とする）\")\nfor temp_c in [5,15,25,35,45,55]:\n    t = temp_c+273.15\n    ratio = math.exp(-ea/r_gas*(1/t-1/base_temp))\n    print(f\"{temp_c:2d}℃ {ratio:7.2f}倍 \" + \"#\"*int(ratio*3))\nprint(\"観察：温度を上げると反応は指数関数的に速くなります\")\n"
   },
   {
    "name": "化学平衡のICE表を二次方程式で解く",
    "code": "# 簡易モデル：A⇌B+C型の学習用計算で、現実の予測ではありません\nimport math\ninitial, k_eq = 1.0, 0.040\nx = (-k_eq + math.sqrt(k_eq**2+4*k_eq*initial))/2\nprint(f\"初期濃度{initial}mol/L 平衡定数K={k_eq}\")\nprint(f\"解離した量 x={x:.3f}mol/L 解離度{x/initial*100:.1f}%\")\nprint(f\"平衡時 A={initial-x:.3f} B={x:.3f} C={x:.3f} mol/L\")\nfor k in [0.001,0.01,0.04,0.2,1.0]:\n    xx = (-k+math.sqrt(k*k+4*k))/2\n    print(f\"K={k:<5} 解離度{xx*100:5.1f}% \" + \"#\"*int(xx*40))\n"
   },
   {
    "name": "放射性崩壊と半減期の推移",
    "code": "# 簡易モデル：半減期一定の学習用計算で、現実の予測ではありません\ninitial, half_life = 1000.0, 8.0\nprint(f\"初期量{initial:.0f} 半減期{half_life}日\")\nfor day in range(0, 41, 4):\n    amount = initial*0.5**(day/half_life)\n    print(f\"{day:2d}日後 {amount:7.1f} \" + \"#\"*int(amount/25))\nprint(\"観察：半減期ごとに量は半分になり、ゼロには近づき続けます\")\nprint('10半減期で量は約1000分の1になります')\nprint('崩壊は確率的で、個々の原子の崩壊時刻は決まりません')\nprint('半減期は温度や圧力ではほとんど変わりません')\n"
   },
   {
    "name": "理想気体の状態方程式計算機",
    "code": "# 簡易モデル：理想気体近似の学習用計算で、現実の予測ではありません\nr_gas = 0.082057\nprint(\"気体の量 温度 圧力 体積\")\nfor mol,temp_c,pressure in [(1,0,1),(1,25,1),(2,25,1),(1,25,2),(0.5,100,1.5)]:\n    volume = mol*r_gas*(temp_c+273.15)/pressure\n    print(f\"{mol}mol {temp_c:3d}℃ {pressure}atm → {volume:6.2f}L \" + \"#\"*int(volume))\nprint(\"観察：温度が高いほど、圧力が低いほど体積は大きくなります\")\nprint('標準状態では1molの気体は約22.4Lです')\nprint('高圧・低温では実在気体とのずれが大きくなります')\nprint('温度は必ず絶対温度Kに直して計算します')\n"
   },
   {
    "name": "溶解度曲線と析出量の計算",
    "code": "# 簡易モデル：作例の溶解度表による学習用計算で、現実の予測ではありません\nsolubility = {0:13,20:32,40:64,60:110,80:169,100:246}\nwater_g, dissolved = 200.0, 180.0\nprint(f\"水{water_g:.0f}gに溶質{dissolved:.0f}gを溶かして冷やす作例\")\nfor temp, sol in sorted(solubility.items(), reverse=True):\n    capacity = sol*water_g/100\n    crystal = max(0, dissolved-capacity)\n    print(f\"{temp:3d}℃ 溶解できる量{capacity:6.0f}g 析出{crystal:6.0f}g \" + \"#\"*int(crystal/4))\nprint(\"観察：冷やすほど溶けきれず結晶として出てきます\")\n"
   },
   {
    "name": "電気分解のファラデー法則で析出量計算",
    "code": "# 簡易モデル：電流効率100%の学習用計算で、現実の予測ではありません\nfaraday = 96485\nprint(\"金属 イオンの価数 モル質量 2A・1時間の析出量\")\nfor name, charge, molar in [(\"銀\",1,107.9),(\"銅\",2,63.5),(\"亜鉛\",2,65.4),(\"アルミニウム\",3,27.0)]:\n    charge_c = 2*3600\n    mass = charge_c/(charge*faraday)*molar\n    print(f\"{name:<8} {charge}価 {molar:6.1f}g/mol → {mass:.2f}g \" + \"#\"*int(mass*3))\nprint(\"観察：価数が大きいほど同じ電気量で析出するモル数は減ります\")\n"
   },
   {
    "name": "燃焼に必要な酸素量と空気量計算",
    "code": "# 簡易モデル：完全燃焼の学習用計算で、燃焼管理の指示ではありません\nfuels = [(\"メタンCH4\",16,2.0),(\"プロパンC3H8\",44,5.0),(\"オクタンC8H18\",114,12.5)]\nfor name, molar, o2_mol in fuels:\n    o2_kg = 1000/molar*o2_mol*32/1000\n    air_kg = o2_kg/0.232\n    print(f\"{name:<12} 燃料1kgに酸素{o2_kg:.2f}kg 空気約{air_kg:.1f}kg \" + \"#\"*int(air_kg))\nprint(\"実際は不完全燃焼を避けるため余分な空気が必要です\")\nprint('空気中の酸素は体積で約21%です')\nprint('酸素不足では一酸化炭素が発生する危険があります')\nprint('排ガス量の見積もりにもこの計算を使います')\n"
   },
   {
    "name": "弱酸の滴定曲線を描く",
    "code": "# 簡易モデル：近似計算の学習用で、現実の予測ではありません\nimport math\nka, acid_ml, acid_m, base_m = 1.8e-5, 50.0, 0.10, 0.10\nprint(\"酢酸50mL 0.10mol/Lを水酸化ナトリウム0.10mol/Lで滴定する作例\")\nfor base_ml in range(0, 71, 10):\n    total = acid_ml+base_ml\n    if base_ml == 0:\n        ph = -math.log10(math.sqrt(ka*acid_m))\n    elif base_ml < 50:\n        ph = -math.log10(ka) + math.log10(base_ml/(50-base_ml))\n    elif base_ml == 50:\n        kb = 1e-14/ka; conc = acid_ml*acid_m/total\n        ph = 14 + math.log10(math.sqrt(kb*conc))\n    else:\n        excess = (base_ml-50)*base_m/total\n        ph = 14 + math.log10(excess)\n    print(f\"塩基{base_ml:2d}mL pH{ph:5.2f} \" + \"#\"*int(ph*3))\n"
   },
   {
    "name": "拡散距離の目安計算（√Dt）",
    "code": "# 簡易モデル：拡散距離の近似による学習用計算で、現実の予測ではありません\nimport math\nprint(\"拡散係数 時間 拡散距離の目安\")\nfor label, d in [(\"気体中\",1e-5),(\"液体中\",1e-9),(\"固体中\",1e-14)]:\n    for hours in [1,24]:\n        dist = math.sqrt(d*hours*3600)\n        print(f\"{label} D={d:.0e}m²/s {hours:2d}時間 約{dist*1000:.2f}mm \" + \"#\"*int(min(dist*1000,40)))\nprint(\"観察：時間を4倍にしても距離は2倍にしかなりません\")\n"
   },
   {
    "name": "酵素反応ミカエリス・メンテン式",
    "code": "# 簡易モデル：定常状態近似の学習用計算で、現実の予測ではありません\nvmax, km = 120.0, 2.5\nprint(f\"最大速度Vmax={vmax} Km={km}mmol/L\")\nfor substrate in [0.25,0.5,1,2.5,5,10,25,50]:\n    v = vmax*substrate/(km+substrate)\n    print(f\"基質{substrate:5.2f}mmol/L 速度{v:6.1f} \" + \"#\"*int(v/3))\nprint(\"観察：基質がKmのとき速度は最大の半分になります\")\nprint('Kmが小さいほど基質との親和性が高い目安です')\nprint('阻害剤があると見かけのKmやVmaxが変わります')\nprint('温度やpHでも酵素活性は大きく変わります')\n"
   },
   {
    "name": "ケプラーの第三法則で公転周期計算",
    "code": "# 簡易モデル：円軌道近似の学習用計算で、現実の予測ではありません\nplanets = [(\"水星\",0.387),(\"金星\",0.723),(\"地球\",1.0),(\"火星\",1.524),(\"木星\",5.20),(\"土星\",9.54),(\"海王星\",30.1)]\nprint(\"惑星 軌道半径(AU) 公転周期\")\nfor name, a in planets:\n    period_years = a**1.5\n    print(f\"{name:<4} {a:6.3f} {period_years:8.2f}年 ({period_years*365.25:.0f}日) \" + \"#\"*int(period_years*2))\nprint(\"観察：周期の二乗は軌道半径の三乗に比例します\")\nprint('人工衛星の周期計算にも同じ法則を使います')\nprint('軌道が楕円でも長半径で周期が決まります')\nprint('中心天体の質量が違うと比例定数も変わります')\n"
   },
   {
    "name": "惑星の表面重力と脱出速度計算",
    "code": "# 簡易モデル：球形惑星の学習用計算で、現実の予測ではありません\nimport math\ng_const = 6.674e-11\nbodies = [(\"地球\",5.97e24,6371),(\"月\",7.35e22,1737),(\"火星\",6.42e23,3390),(\"木星\",1.90e27,69911)]\nfor name, mass, radius_km in bodies:\n    r = radius_km*1000\n    gravity = g_const*mass/r**2\n    escape = math.sqrt(2*g_const*mass/r)/1000\n    print(f\"{name:<4} 表面重力{gravity:5.2f}m/s² 脱出速度{escape:5.2f}km/s \" + \"#\"*int(escape*2))\nprint(\"観察：質量が大きく半径が小さいほど脱出速度は大きくなります\")\n"
   },
   {
    "name": "星の等級と距離モジュラス計算",
    "code": "# 簡易モデル：星間吸収なしの学習用計算で、現実の予測ではありません\nprint(\"見かけの等級 絶対等級 距離\")\nfor apparent, absolute in [(0,0),(1,-2),(3,1),(5,5),(8,2),(10,5)]:\n    dist_pc = 10**((apparent-absolute+5)/5)\n    print(f\"{apparent:4.0f}等 {absolute:4.0f}等 → {dist_pc:9.1f}パーセク ({dist_pc*3.26:.0f}光年)\")\nprint(\"等級が5違うと明るさは100倍違います\")\nprint('1パーセクは約3.26光年です')\nprint('年周視差が小さいほど星は遠くにあります')\nprint('星間物質による減光があると距離は過大評価されます')\nprint('絶対等級は10パーセク先で見た明るさです')\n"
   },
   {
    "name": "月齢と月の満ち欠け計算",
    "code": "# 簡易モデル：朔望月の近似による学習用計算で、現実の予測ではありません\nimport math\nsynodic = 29.53\nprint(\"新月からの日数 月齢 輝いている割合 形の目安\")\nfor day in range(0, 30, 3):\n    phase = day/synodic\n    illum = (1-math.cos(2*math.pi*phase))/2\n    names = [\"新月\",\"三日月\",\"上弦\",\"満ちていく月\",\"満月\",\"欠けていく月\",\"下弦\",\"明け方の月\"]\n    label = names[min(int(phase*8+0.5)%8,7)]\n    print(f\"{day:2d}日 月齢{day:4.1f} {illum*100:5.1f}% {label} \" + \"●\"*int(illum*10))\n"
   },
   {
    "name": "望遠鏡の倍率・分解能・集光力計算",
    "code": "# 簡易モデル：理想光学系の学習用計算で、現実の予測ではありません\nprint(\"口径 焦点距離 接眼レンズ 倍率 分解能 集光力(肉眼比)\")\nfor aperture, focal, eyepiece in [(60,700,10),(80,900,10),(100,1000,10),(150,1200,10),(200,1200,10)]:\n    mag = focal/eyepiece\n    resolution = 116/aperture\n    light = (aperture/7)**2\n    print(f\"{aperture:3d}mm {focal:4d}mm {eyepiece}mm {mag:.0f}倍 {resolution:.2f}秒角 {light:.0f}倍 \" + \"#\"*int(light/40))\nprint(\"観察：口径が大きいほど暗い天体が見え、細部も分かります\")\n"
   },
   {
    "name": "ウィーンの変位則で星の色を見積もる",
    "code": "# 簡易モデル：黒体放射近似の学習用計算で、現実の予測ではありません\nstars = [(\"赤色矮星\",3200),(\"太陽\",5778),(\"白色星\",9500),(\"青白い星\",20000),(\"高温星\",40000)]\nfor name, temp in stars:\n    peak_nm = 2.898e6/temp\n    print(f\"{name:<8} 表面温度{temp:5d}K 放射ピーク{peak_nm:6.0f}nm \" + \"#\"*int(peak_nm/30))\nprint(\"観察：高温な星ほどピークは短波長側へ移り、青白く見えます\")\nprint('可視光の波長はおよそ380〜780nmです')\nprint('太陽のピークは可視光の真ん中付近にあります')\nprint('温度計が使えない高温物体の測温にも応用されます')\nprint('放射の総量は温度の4乗に比例します')\n"
   },
   {
    "name": "ロケット方程式で速度増分を計算",
    "code": "# 簡易モデル：重力損失なしの学習用計算で、現実の予測ではありません\nimport math\nexhaust = 3000.0\nprint(f\"排気速度{exhaust:.0f}m/s 質量比と速度増分Δv\")\nfor ratio in [1.5,2,3,4,6,10,20]:\n    dv = exhaust*math.log(ratio)\n    print(f\"初期/最終質量比{ratio:4.1f} Δv{dv:6.0f}m/s \" + \"#\"*int(dv/200))\nprint(\"観察：質量比を上げてもΔvは対数でしか伸びません\")\n"
   },
   {
    "name": "【予想の仕組み】流星群の出現数ポアソン推定",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport math\nrate_per_hour, hours = 24.0, 0.5\nlam = rate_per_hour*hours\nprint(f\"1時間あたり平均{rate_per_hour:.0f}個、{hours}時間観察する作例（平均{lam:.0f}個）\")\nfor k in range(4, 23, 2):\n    p = math.exp(-lam)*lam**k/math.factorial(k)\n    print(f\"{k:2d}個見える確率{p*100:4.1f}% \" + \"#\"*int(p*300))\nprint(\"注記：的中保証なし・参考例・作例データ。実際の流星群予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】反応収率のばらつきモンテカルロ",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport random\nrandom.seed(17)\nyields = []\nfor _ in range(5000):\n    temp_factor = random.gauss(1.0, 0.05)\n    mixing = random.gauss(1.0, 0.04)\n    yields.append(max(0, min(100, 82*temp_factor*mixing)))\nyields.sort()\nprint(\"収率(%)の分布（温度と混合のばらつきを仮定した作例）\")\nfor q in [5,25,50,75,95]:\n    v = yields[int(len(yields)*q/100)]\n    print(f\"{q:2d}%点 {v:.1f}% \" + \"#\"*int(v/2))\nprint(\"注記：的中保証なし・参考例・作例データ。実際の実験結果の予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】放射線計数のポアソン分布",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport math\nlam = 30.0\nprint(f\"平均{lam:.0f}カウント/分の計数分布（作例）\")\nfor k in range(15, 49, 3):\n    p = math.exp(-lam)*lam**k/math.factorial(k)\n    print(f\"{k:2d}カウント 確率{p*100:4.1f}% \" + \"#\"*int(p*400))\nprint(f\"標準偏差の目安は√平均 = {math.sqrt(lam):.1f}カウントです\")\nprint(\"注記：的中保証なし・参考例・作例データ。実際の測定値の予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】小惑星接近距離の不確かさ",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport random, math\nrandom.seed(23)\ndistances = []\nfor _ in range(8000):\n    x = random.gauss(1.8, 0.45)\n    y = random.gauss(0.0, 0.35)\n    distances.append(math.hypot(x, y))\ndistances.sort()\nprint(\"最接近距離（月までの距離を1とする作例）の分布\")\nfor q in [1,5,50,95,99]:\n    v = distances[int(len(distances)*q/100)]\n    print(f\"{q:2d}%点 {v:.2f} \" + \"#\"*int(v*15))\nprint(f\"月距離以内に入る割合 {sum(d<1 for d in distances)/len(distances)*100:.1f}%\")\nprint(\"注記：的中保証なし・参考例・作例データ。実際の天体接近予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】星空観測の成功確率推定",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport random\nrandom.seed(29)\nsuccess = 0; trials = 6000\nfor _ in range(trials):\n    cloud = random.betavariate(2, 5)\n    moonlight = random.uniform(0, 0.6)\n    transparency = random.gauss(0.85, 0.1)\n    score = (1-cloud)*transparency - moonlight*0.4\n    if score > 0.45:\n        success += 1\nprint(f\"観測条件の作例を{trials}回再現しました\")\nprint(f\"よく見える条件になる割合 {success/trials*100:.1f}%\")\nprint(\"雲量や月明かりが強いほど成功割合は下がる傾向を仮定しています\")\nprint(\"注記：的中保証なし・参考例・作例データ。実際の天気・観測予想ではありません\")\n"
   }
  ]
 },
 "py62": {
  "label": "シミュレーション・計算：交通・都市・災害対策",
  "items": [
   {
    "name": "乗り物図鑑：制動距離の比較計算",
    "code": "# 簡易モデル：図鑑データは作例の近似・目安で、現実の予測ではありません\nvehicles = [(\"自転車\",25,3.5),(\"軽自動車\",60,6.5),(\"普通車\",60,7.0),(\"バス\",60,5.0),(\"トラック\",60,4.5),(\"新幹線(非常)\",300,2.5)]\nprint(\"乗り物 初速 減速度 空走+制動距離（反応1秒）\")\nfor name, kmh, decel in vehicles:\n    v = kmh/3.6\n    total = v*1.0 + v*v/(2*decel)\n    print(f\"{name:<12} {kmh:3d}km/h {decel:.1f}m/s² {total:7.1f}m \" + \"#\"*int(total/8))\nprint(\"注記：内蔵データは近似・目安の作例です。路面や車両状態で大きく変わります\")\n"
   },
   {
    "name": "乗り物図鑑：燃費と航続距離の比較",
    "code": "# 簡易モデル：図鑑データは作例の近似・目安で、現実の予測ではありません\nvehicles = [(\"原付\",50,4),(\"軽自動車\",22,27),(\"ハイブリッド車\",28,36),(\"普通車\",14,50),(\"大型トラック\",4,200)]\nprint(\"乗り物 燃費 タンク 航続距離 100kmの燃料\")\nfor name, economy, tank in vehicles:\n    print(f\"{name:<14} {economy:4.0f}km/L {tank:3d}L {economy*tank:5.0f}km {100/economy:.1f}L \" + \"#\"*int(economy*tank/40))\nprint(\"注記：内蔵データは近似・目安の作例です。走り方や積載で変わります\")\nprint('エアコンや渋滞で燃費は悪化します')\nprint('航続距離は給油計画の目安になります')\nprint('注記：カタログ値と実走行値は異なる場合があります')\nprint('積載量が増えると燃費は下がります')\n"
   },
   {
    "name": "乗り物図鑑：加速性能と平均加速度",
    "code": "# 簡易モデル：図鑑データは作例の近似・目安で、現実の予測ではありません\nvehicles = [(\"自転車(人力)\",8.0),(\"軽自動車\",13.0),(\"普通車\",9.5),(\"スポーツカー\",4.5),(\"電動バイク\",6.0)]\ntarget = 100/3.6\nprint(\"乗り物 0-100km/h時間 平均加速度 重力加速度比\")\nfor name, seconds in vehicles:\n    accel = target/seconds\n    print(f\"{name:<14} {seconds:5.1f}秒 {accel:5.2f}m/s² {accel/9.81:.2f}G \" + \"#\"*int(accel*6))\nprint(\"注記：内蔵データは近似・目安の作例です。実際は速度域で加速度が変わります\")\n"
   },
   {
    "name": "乗り物図鑑：人キロあたりエネルギー比較",
    "code": "# 簡易モデル：図鑑データは作例の近似・目安で、現実の予測ではありません\nmodes = [(\"徒歩\",0.20,1),(\"自転車\",0.06,1),(\"路線バス\",12.0,25),(\"電車(1編成)\",180.0,400),(\"普通車\",2.2,1.4)]\nprint(\"移動手段 1kmのエネルギー 乗車人数 1人1kmあたり\")\nfor name, mj_per_km, people in modes:\n    per_person = mj_per_km/people\n    print(f\"{name:<12} {mj_per_km:7.2f}MJ {people:5.1f}人 {per_person:.3f}MJ/人km \" + \"#\"*int(per_person*20))\nprint(\"注記：内蔵データは近似・目安の作例です。乗車率で順位が変わります\")\nprint('乗車率が上がるほど公共交通の効率は良くなります')\nprint('徒歩・自転車は食料エネルギーの換算です')\nprint('注記：車両製造やインフラのエネルギーは含みません')\n"
   },
   {
    "name": "乗り物図鑑：速度と旋回半径の比較",
    "code": "# 簡易モデル：図鑑データは作例の近似・目安で、現実の予測ではありません\nvehicles = [(\"自転車\",15,0.35),(\"普通車\",40,0.55),(\"バス\",30,0.45),(\"鉄道(カント込み)\",80,0.18)]\nprint(\"乗り物 速度 許容横加速度 最小旋回半径\")\nfor name, kmh, g_allow in vehicles:\n    v = kmh/3.6\n    radius = v*v/(g_allow*9.81)\n    print(f\"{name:<16} {kmh:3d}km/h {g_allow:.2f}G {radius:7.1f}m \" + \"#\"*int(radius/8))\nprint(\"注記：内蔵データは近似・目安の作例です。路面摩擦や設計で変わります\")\n"
   },
   {
    "name": "EV充電時間と航続距離の計算",
    "code": "# 簡易モデル：充電速度一定の学習用計算で、現実の予測ではありません\nbattery_kwh, consumption = 60.0, 0.16\nprint(f\"電池容量{battery_kwh:.0f}kWh 電費{consumption}kWh/km 満充電航続{battery_kwh/consumption:.0f}km\")\nfor power in [3,6,10,50,90,150]:\n    hours = battery_kwh*0.7/power\n    print(f\"充電器{power:3d}kW 20→90% 約{hours*60:5.0f}分 \" + \"#\"*int(hours*20))\nprint(\"実際は電池残量や温度で充電速度が落ちる区間があります\")\nprint('急速充電は80%を超えると速度が落ちることが多いです')\nprint('冬は電池性能と暖房で航続距離が短くなります')\nprint('自宅充電は夜間の安い電気を使える場合があります')\n"
   },
   {
    "name": "信号交差点の最適サイクル長計算",
    "code": "# 簡易モデル：ウェブスター式の学習用計算で、現実の予測ではありません\nlost_time = 12.0\nflows = [(\"南北方向\",0.38),(\"東西方向\",0.30),(\"右折専用\",0.12)]\ny_total = sum(y for _,y in flows)\ncycle = (1.5*lost_time+5)/(1-y_total)\nprint(f\"流量比の合計{y_total:.2f} 損失時間{lost_time:.0f}秒\")\nprint(f\"最適サイクル長の目安 {cycle:.0f}秒\")\nfor name,y in flows:\n    green = (cycle-lost_time)*y/y_total\n    print(f\"{name} 流量比{y:.2f} 青時間の目安{green:.0f}秒 \" + \"#\"*int(green))\n"
   },
   {
    "name": "道路容量と最適密度の計算",
    "code": "# 簡易モデル：グリーンシールズ式の学習用計算で、渋滞の予測ではありません\nfree_speed, jam_density = 60.0, 140.0\nopt_density = jam_density/2\nopt_speed = free_speed/2\ncapacity = opt_density*opt_speed\nprint(f\"自由速度{free_speed:.0f}km/h 渋滞密度{jam_density:.0f}台/km\")\nprint(f\"容量最大の密度{opt_density:.0f}台/km 速度{opt_speed:.0f}km/h 容量{capacity:.0f}台/時\")\nfor density in [20,40,60,70,90,120]:\n    speed = free_speed*(1-density/jam_density)\n    print(f\"密度{density:3d}台/km 速度{speed:4.0f}km/h 流量{density*speed:5.0f}台/時 \" + \"#\"*int(density*speed/60))\n"
   },
   {
    "name": "バス運行に必要な車両数の計算",
    "code": "# 簡易モデル：往復時間と間隔だけの学習用計算で、現実の予測ではありません\nround_trip_min = 74.0\nprint(f\"往復所要時間{round_trip_min:.0f}分（折り返し含む作例）\")\nfor headway in [5,8,10,12,15,20,30]:\n    buses = -(-round_trip_min//headway)\n    print(f\"運行間隔{headway:2d}分 → 必要車両{int(buses):2d}台 \" + \"■\"*int(buses))\nprint(\"予備車や運転士の休憩は別に必要です\")\nprint('渋滞で往復時間が延びると必要車両は増えます')\nprint('間隔を半分にすると車両数はほぼ2倍になります')\nprint('運転士の勤務時間の制約も別にあります')\n"
   },
   {
    "name": "鉄道の加減速と駅間所要時間",
    "code": "# 簡易モデル：等加速度の学習用計算で、ダイヤの予測ではありません\ndistance, vmax, accel, decel = 1800.0, 22.0, 0.9, 1.0\nt_acc, d_acc = vmax/accel, vmax**2/(2*accel)\nt_dec, d_dec = vmax/decel, vmax**2/(2*decel)\ncruise = max(distance-d_acc-d_dec, 0)\nt_cruise = cruise/vmax\nprint(f\"駅間{distance:.0f}m 最高速度{vmax*3.6:.0f}km/h\")\nprint(f\"加速{t_acc:.1f}秒/{d_acc:.0f}m 巡航{t_cruise:.1f}秒/{cruise:.0f}m 減速{t_dec:.1f}秒/{d_dec:.0f}m\")\nprint(f\"合計所要時間 約{t_acc+t_cruise+t_dec:.1f}秒 平均速度{distance/(t_acc+t_cruise+t_dec)*3.6:.1f}km/h\")\n"
   },
   {
    "name": "避難時の出口ボトルネック流量計算",
    "code": "# 簡易モデル：出口幅と流量係数だけの学習用計算で、避難の予測ではありません\npeople, flow_per_m = 600, 1.3\nprint(f\"避難者{people}人 出口の比流量{flow_per_m}人/(m·秒)\")\nfor width in [0.9,1.2,1.8,2.4,3.6]:\n    seconds = people/(width*flow_per_m)\n    print(f\"出口幅{width:.1f}m 通過時間 約{seconds:.0f}秒 \" + \"#\"*int(seconds/15))\nprint(\"実際は誘導・混雑・階段などで大きく変わります。訓練と計画が重要です\")\nprint('出口を2か所に分けると混雑は分散します')\nprint('階段では水平移動より流量が下がります')\nprint('避難訓練で実際の時間を測ることが大切です')\n"
   },
   {
    "name": "避難経路の最短路ダイクストラ探索",
    "code": "# 簡易モデル：作例の道路網による学習用計算で、実際の避難指示ではありません\nimport heapq\ngraph = {\"自宅\":[(\"交差点A\",3),(\"橋\",6)],\"交差点A\":[(\"自宅\",3),(\"公園\",4),(\"学校\",7)],\"橋\":[(\"自宅\",6),(\"学校\",5)],\"公園\":[(\"交差点A\",4),(\"避難所\",3)],\"学校\":[(\"交差点A\",7),(\"橋\",5),(\"避難所\",4)],\"避難所\":[(\"公園\",3),(\"学校\",4)]}\ndist = {\"自宅\":0}; prev = {}; queue=[(0,\"自宅\")]\nwhile queue:\n    d,node = heapq.heappop(queue)\n    if d != dist.get(node):\n        continue\n    for nxt,w in graph[node]:\n        if d+w < dist.get(nxt, 999):\n            dist[nxt]=d+w; prev[nxt]=node; heapq.heappush(queue,(d+w,nxt))\npath=[]; node=\"避難所\"\nwhile node != \"自宅\":\n    path.append(node); node=prev[node]\npath.append(\"自宅\"); path.reverse()\nprint(\"最短経路:\", \" → \".join(path))\nprint(f\"合計{dist['避難所']}分（作例の所要時間）\")\nprint(\"災害時は自治体の避難情報に従ってください\")\n"
   },
   {
    "name": "雨水貯留池の必要容量計算",
    "code": "# 簡易モデル：流入と放流の差だけの学習用計算で、治水の予測ではありません\ninflow = [0,2,5,9,14,18,15,10,6,3,1,0]\noutflow, dt = 4.0, 600\nstorage = peak = 0.0\nfor i,q in enumerate(inflow):\n    storage = max(0, storage+(q-outflow)*dt)\n    peak = max(peak, storage)\n    print(f\"{i*10:3d}分 流入{q:4.1f}m³/s 貯留量{storage:7.0f}m³ \" + \"#\"*int(storage/300))\nprint(f\"必要な貯留容量の目安 約{peak:.0f}m³\")\n"
   },
   {
    "name": "地震のエネルギーと距離減衰の目安",
    "code": "# 簡易モデル：経験式の学習用計算で、震度の予測ではありません\nprint(\"マグニチュード エネルギー(J) TNT換算\")\nfor mag in [4,5,6,7,8,9]:\n    energy = 10**(1.5*mag+4.8)\n    print(f\"M{mag} {energy:.2e}J 約{energy/4.184e9:.2e}トン \" + \"#\"*int(mag*4))\nprint(\"観察：Mが1増えるとエネルギーは約32倍になります\")\nfor dist in [10,30,100,300]:\n    amp = 1/dist\n    print(f\"距離{dist:3d}km 揺れの振幅の相対目安{amp:.3f} \" + \"#\"*int(amp*200))\n"
   },
   {
    "name": "津波の伝播速度と到達時間計算",
    "code": "# 簡易モデル：浅水波近似の学習用計算で、津波の予測ではありません\nimport math\ng = 9.81\nprint(\"水深 伝播速度 100km先への到達時間\")\nfor depth in [10,50,200,1000,4000]:\n    speed = math.sqrt(g*depth)\n    minutes = 100000/speed/60\n    print(f\"{depth:4d}m {speed*3.6:6.0f}km/h 約{minutes:5.1f}分 \" + \"#\"*int(speed))\nprint(\"実際の津波は地形で大きく変わります。警報が出たらすぐ避難してください\")\n"
   },
   {
    "name": "斜面の安全率簡易計算",
    "code": "# 簡易モデル：無限斜面近似の学習用計算で、斜面の安全性の判定ではありません\nimport math\ncohesion, unit_weight, depth = 8.0, 18.0, 2.0\nfriction = math.radians(30)\nprint(\"斜面角度 安全率の目安（1未満は不安定側）\")\nfor deg in [15,20,25,30,35,40]:\n    th = math.radians(deg)\n    resist = cohesion + unit_weight*depth*math.cos(th)**2*math.tan(friction)\n    driving = unit_weight*depth*math.sin(th)*math.cos(th)\n    fs = resist/driving\n    print(f\"{deg:2d}度 {fs:.2f} \" + \"#\"*int(fs*15))\nprint(\"地下水や地質で大きく変わるため、専門家の調査が必要です\")\n"
   },
   {
    "name": "室内の換気とCO2濃度の推移",
    "code": "# 簡易モデル：完全混合の学習用計算で、室内環境の予測ではありません\nroom_m3, people = 60.0, 4\ngeneration = people*0.018\noutdoor = 420.0\nprint(f\"部屋{room_m3:.0f}m³ {people}人 外気CO2 {outdoor:.0f}ppm\")\nfor ach in [0.3,0.5,1.0,2.0]:\n    steady = outdoor + generation/(room_m3*ach)*1e6\n    print(f\"換気回数{ach:.1f}回/時 定常濃度 約{steady:.0f}ppm \" + \"#\"*int(steady/60))\nprint(\"観察：換気量を2倍にすると室内発生分の濃度は半分になります\")\n"
   },
   {
    "name": "露点温度と結露リスク計算",
    "code": "# 簡易モデル：マグヌス式の学習用計算で、結露の予測ではありません\nimport math\ndef dew_point(temp, rh):\n    a,b = 17.27,237.7\n    alpha = math.log(rh/100)+a*temp/(b+temp)\n    return b*alpha/(a-alpha)\nprint(\"室温 湿度 露点 窓表面12℃で結露するか\")\nfor temp,rh in [(20,40),(20,60),(22,60),(24,70),(18,80)]:\n    dp = dew_point(temp,rh)\n    print(f\"{temp}℃ {rh}% 露点{dp:.1f}℃ {'結露しやすい' if dp>12 else '結露しにくい'} \" + \"#\"*int(dp*2))\n"
   },
   {
    "name": "配送ルート最近傍法で巡回順を決める",
    "code": "# 簡易モデル：直線距離の学習用計算で、実際の配送計画ではありません\nimport math\npoints = {\"拠点\":(0,0),\"A店\":(2,3),\"B店\":(5,1),\"C店\":(4,5),\"D店\":(-2,4),\"E店\":(-3,-2),\"F店\":(1,-4)}\nunvisited = set(points)-{\"拠点\"}; current=\"拠点\"; route=[\"拠点\"]; total=0.0\nwhile unvisited:\n    nxt = min(unvisited, key=lambda p: math.dist(points[current],points[p]))\n    total += math.dist(points[current],points[nxt])\n    route.append(nxt); unvisited.remove(nxt); current=nxt\ntotal += math.dist(points[current],points[\"拠点\"]); route.append(\"拠点\")\nprint(\"巡回順:\", \" → \".join(route))\nprint(f\"総距離 約{total:.1f}km（作例の座標）\")\nprint(\"最近傍法は速い代わりに最適解とは限りません\")\n"
   },
   {
    "name": "自転車のギア比と速度・ケイデンス計算",
    "code": "# 簡易モデル：タイヤ周長固定の学習用計算で、現実の予測ではありません\nwheel_m = 2.10\nprint(\"前ギア 後ギア ギア比 ケイデンス80rpmの速度\")\nfor front, rear in [(34,28),(34,17),(50,25),(50,17),(50,11)]:\n    ratio = front/rear\n    speed = ratio*wheel_m*80*60/1000\n    print(f\"{front}T {rear}T {ratio:.2f} {speed:5.1f}km/h \" + \"#\"*int(speed))\nprint(\"観察：ギア比が大きいほど1回転で進む距離は長くなります\")\n"
   },
   {
    "name": "防災備蓄の必要量計算",
    "code": "# 簡易モデル：人数と日数からの学習用計算で、備蓄計画の目安です\npeople, days = 4, 7\nitems = [(\"飲料水\",3.0,\"L\"),(\"主食\",3,\"食\"),(\"缶詰・レトルト\",2,\"個\"),(\"簡易トイレ\",5,\"回分\")]\nprint(f\"{people}人×{days}日分の備蓄目安\")\nfor name, per_day, unit in items:\n    total = people*days*per_day\n    print(f\"{name:<14} 1人1日{per_day}{unit} → 合計{total:.0f}{unit} \" + \"#\"*int(total/10))\nprint(\"乳幼児・高齢者・ペット・常備薬など家庭に合わせて調整してください\")\n"
   },
   {
    "name": "【予想の仕組み】到着時刻の分布モンテカルロ",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport random\nrandom.seed(31)\ntimes = []\nfor _ in range(6000):\n    t = random.gauss(42,5) + max(0, random.gauss(0,7))\n    times.append(t)\ntimes.sort()\nprint(\"所要時間（分）の分布（作例）\")\nfor q in [50,75,90,95,99]:\n    v = times[int(len(times)*q/100)]\n    print(f\"{q:2d}%点 {v:.0f}分 \" + \"#\"*int(v))\nprint(f\"60分以内に着く割合 {sum(t<=60 for t in times)/len(times)*100:.1f}%\")\nprint(\"注記：的中保証なし・参考例・作例データ。実際の到着予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】渋滞発生確率の推定モデル",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport math\ndef jam_prob(flow_ratio, rain):\n    z = -4.5 + 5.0*flow_ratio + (1.2 if rain else 0)\n    return 1/(1+math.exp(-z))\nprint(\"交通量/容量 晴れの渋滞確率 雨の渋滞確率\")\nfor ratio in [0.5,0.7,0.85,1.0,1.1]:\n    print(f\"{ratio:.2f} {jam_prob(ratio,False)*100:5.1f}% {jam_prob(ratio,True)*100:5.1f}% \" + \"#\"*int(jam_prob(ratio,True)*40))\nprint(\"注記：的中保証なし・参考例・作例データ。実際の渋滞予想ではありません\")\n"
   },
   {
    "name": "【予想の仕組み】避難完了時間の分布推定",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport random\nrandom.seed(37)\ntimes = []\nfor _ in range(5000):\n    start_delay = random.expovariate(1/6)\n    walk = random.gauss(14,3)\n    congestion = max(0, random.gauss(4,3))\n    times.append(start_delay+walk+congestion)\ntimes.sort()\nprint(\"避難完了までの時間（分）の分布（作例）\")\nfor q in [50,80,90,95,99]:\n    v = times[int(len(times)*q/100)]\n    print(f\"{q:2d}%点 {v:.0f}分 \" + \"#\"*int(v))\nprint(\"注記：的中保証なし・参考例・作例データ。実際の避難予想ではありません。警報時はすぐ行動してください\")\n"
   },
   {
    "name": "【予想の仕組み】バス遅延の分布と余裕時間",
    "code": "# 簡易モデル／予想の仕組み：的中保証なし・参考例・作例データです。外部通信なし\nimport random\nrandom.seed(41)\ndelays = [max(-2, random.gauss(3,4)) for _ in range(6000)]\ndelays.sort()\nprint(\"遅延（分）の分布（作例）\")\nfor q in [50,80,90,95,99]:\n    v = delays[int(len(delays)*q/100)]\n    print(f\"{q:2d}%点 {v:.1f}分 \" + \"#\"*int(max(v,0)*4))\nprint(f\"10分以上遅れる割合 {sum(d>=10 for d in delays)/len(delays)*100:.1f}%\")\nprint(\"注記：的中保証なし・参考例・作例データ。実際の運行予想ではありません\")\n"
   }
  ]
 },
 "py63": {
  "label": "暗号・符号・圧縮の仕組み",
  "items": [
   {
    "name": "シーザー暗号を頻度分析で破る",
    "code": "plain=\"THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG AND RUNS TO THE RIVER\"\nshift=7\ncipher=\"\".join(chr((ord(c)-65+shift)%26+65) if c.isalpha() else c for c in plain)\nprint(\"暗号文:\",cipher)\n# 英語で最頻出のEを手がかりに鍵を推定する\nfrom collections import Counter\nfreq=Counter(c for c in cipher if c.isalpha())\nmost=freq.most_common(3)\nprint(\"頻出文字:\",most)\nfor ch,count in most:\n    guess=(ord(ch)-ord(\"E\"))%26\n    decoded=\"\".join(chr((ord(c)-65-guess)%26+65) if c.isalpha() else c for c in cipher)\n    print(f\"{ch}をEと仮定(鍵{guess}):\",decoded[:40])"
   },
   {
    "name": "ヴィジュネル暗号と鍵の繰り返し",
    "code": "plain=\"ATTACKATDAWN\"; key=\"LEMON\"\ndef vig(text,key,sign):\n    out=\"\"\n    for i,c in enumerate(text):\n        k=ord(key[i%len(key)])-65\n        out+=chr((ord(c)-65+sign*k)%26+65)\n    return out\ncipher=vig(plain,key,1)\nprint(\"平文\",plain,\"鍵\",key)\nprint(\"暗号\",cipher)\nprint(\"復号\",vig(cipher,key,-1))\nprint(\"同じAでも位置で違う文字になるため頻度分析に強い\")\nprint(\"ただし鍵の長さが分かると、列ごとにシーザー暗号に分解できる\")"
   },
   {
    "name": "プレイフェア暗号の2文字組変換",
    "code": "key=\"MONARCHY\"\nseen=[]; \nfor c in key+\"ABCDEFGHIKLMNOPQRSTUVWXYZ\":\n    if c not in seen: seen.append(c)\ngrid=[seen[i*5:(i+1)*5] for i in range(5)]\nfor row in grid: print(\" \".join(row))\npos={c:(i,j) for i,row in enumerate(grid) for j,c in enumerate(row)}\ndef enc_pair(a,b):\n    r1,c1=pos[a]; r2,c2=pos[b]\n    if r1==r2: return grid[r1][(c1+1)%5]+grid[r2][(c2+1)%5]\n    if c1==c2: return grid[(r1+1)%5][c1]+grid[(r2+1)%5][c2]\n    return grid[r1][c2]+grid[r2][c1]\nfor pair in [\"HE\",\"LL\",\"OW\",\"OR\",\"LD\"]:\n    a,b=pair if pair[0]!=pair[1] else (pair[0],\"X\")\n    print(pair,\"→\",enc_pair(a,b))"
   },
   {
    "name": "ヒル暗号を行列で暗号化",
    "code": "# 2x2行列 [[3,3],[2,5]] を法26で使う\nM=[[3,3],[2,5]]\nplain=\"HELP\"\nnums=[ord(c)-65 for c in plain]\ncipher=[]\nfor i in range(0,len(nums),2):\n    x,y=nums[i],nums[i+1]\n    cipher += [(M[0][0]*x+M[0][1]*y)%26,(M[1][0]*x+M[1][1]*y)%26]\nprint(plain,\"→\",\"\".join(chr(n+65) for n in cipher))\ndet=(M[0][0]*M[1][1]-M[0][1]*M[1][0])%26\nprint(\"行列式\",det,\"(26と互いに素でないと復号できない)\")\ninv_det=pow(det,-1,26)\nMinv=[[M[1][1]*inv_det%26,-M[0][1]*inv_det%26],[-M[1][0]*inv_det%26,M[0][0]*inv_det%26]]\nback=[]\nfor i in range(0,len(cipher),2):\n    x,y=cipher[i],cipher[i+1]\n    back += [(Minv[0][0]*x+Minv[0][1]*y)%26,(Minv[1][0]*x+Minv[1][1]*y)%26]\nprint(\"復号:\",\"\".join(chr(n+65) for n in back))"
   },
   {
    "name": "転置暗号は文字を並べ替えるだけ",
    "code": "plain=\"MEETMEATTHEPARKGATE\"\ncols=5\nrows=[plain[i:i+cols] for i in range(0,len(plain),cols)]\nfor r in rows: print(r)\norder=[2,0,4,1,3]  # 列を読む順番が鍵\ncipher=\"\".join(rows[r][c] for c in order for r in range(len(rows)) if c<len(rows[r]))\nprint(\"列の順序\",order,\"→ 暗号文\",cipher)\nprint(\"文字の頻度は平文と全く同じ。並びだけが秘密\")\nfrom collections import Counter\nprint(\"頻度が一致:\",Counter(plain)==Counter(cipher))"
   },
   {
    "name": "ワンタイムパッドとXORの可逆性",
    "code": "import random\nrandom.seed(42)\nmsg=\"SECRET\".encode()\nkey=bytes(random.randrange(256) for _ in msg)\ncipher=bytes(m^k for m,k in zip(msg,key))\nback=bytes(c^k for c,k in zip(cipher,key))\nprint(\"平文\",msg); print(\"鍵  \",key.hex()); print(\"暗号\",cipher.hex())\nprint(\"復号\",back)\nprint(\"鍵が真の乱数で一度きりなら、原理的に解読不能\")\nprint(\"同じ鍵を再利用すると2つの平文のXORが漏れる\")"
   },
   {
    "name": "RSA暗号の鍵生成から復号まで",
    "code": "p,q=61,53\nn=p*q; phi=(p-1)*(q-1); e=17\nd=pow(e,-1,phi)\nprint(f\"p={p} q={q} n={n} φ(n)={phi} 公開鍵(e={e},n={n}) 秘密鍵d={d}\")\nfor m in [65,66,67]:\n    c=pow(m,e,n); back=pow(c,d,n)\n    print(f\"平文{m}({chr(m)}) → 暗号{c} → 復号{back}({chr(back)})\")\nprint(\"nの素因数分解が難しいことが安全性の土台（実物は数百桁）\")"
   },
   {
    "name": "ディフィー・ヘルマン鍵交換",
    "code": "p,g=23,5  # 小さな例\na,b=6,15  # 各自の秘密\nA=pow(g,a,p); B=pow(g,b,p)\nprint(f\"公開 p={p} g={g}、Aの公開値{A}、Bの公開値{B}\")\nshared_a=pow(B,a,p); shared_b=pow(A,b,p)\nprint(f\"Aが計算した共有鍵 {shared_a}、Bが計算した共有鍵 {shared_b}\")\nprint(\"盗聴者はA,Bを見ても秘密a,bを簡単には逆算できない（離散対数）\")\nprint(\"実物では数千ビットの素数を使い、盗聴者の計算を不可能にする\")"
   },
   {
    "name": "楕円曲線の点の加算とスカラー倍",
    "code": "# y^2 = x^3 + 2x + 3 (mod 97) 上の点の演算\np,a=97,2\ndef add(P,Q):\n    if P is None: return Q\n    if Q is None: return P\n    x1,y1=P; x2,y2=Q\n    if x1==x2 and (y1+y2)%p==0: return None\n    if P==Q: lam=(3*x1*x1+a)*pow(2*y1,-1,p)%p\n    else: lam=(y2-y1)*pow(x2-x1,-1,p)%p\n    x3=(lam*lam-x1-x2)%p; y3=(lam*(x1-x3)-y1)%p\n    return x3,y3\nP=(3,6)\nprint(\"Pが曲線上か:\",(6*6)%p,(27+6+3)%p)\nR=None\nfor k in range(1,9):\n    R=add(R,P); print(f\"{k}P = {R}\")\nprint(\"kPからkを逆算する難しさが楕円曲線暗号の土台\")"
   },
   {
    "name": "ファイステル構造の簡易ブロック暗号",
    "code": "# DESや旧来暗号の骨格。左右を入れ替えながら混ぜる\ndef round_fn(half,key):\n    return ((half*7+key*13) ^ (half<<3)) & 0xFF\ndef encrypt(block,keys):\n    L,R=block>>8,block&0xFF\n    for k in keys:\n        L,R=R,L^round_fn(R,k)\n        print(f\"  L={L:08b} R={R:08b}\")\n    return (L<<8)|R\nkeys=[0x3A,0x91,0xC4,0x57]\nplain=0x4869\nprint(f\"平文 {plain:04X}\")\ncipher=encrypt(plain,keys)\nprint(f\"暗号 {cipher:04X}\")\n# 復号は鍵を逆順に同じ構造へ入れる\nL,R=cipher>>8,cipher&0xFF\nfor k in reversed(keys):\n    L,R=R^round_fn(L,k),L\nprint(f\"復号 {(L<<8)|R:04X}\")"
   },
   {
    "name": "LFSRで擬似乱数列を生成し周期を見る",
    "code": "state=0b1011\nseen={}; seq=[]\nfor i in range(20):\n    if state in seen: print(f\"{i}歩目で状態が再訪。周期{i-seen[state]}\"); break\n    seen[state]=i\n    bit=state&1; seq.append(bit)\n    feedback=((state>>0)^(state>>1))&1\n    state=(state>>1)|(feedback<<3)\n    print(f\"{i}: 状態{state:04b} 出力{bit}\")\nprint(\"出力列:\",\"\".join(map(str,seq)))\nprint(\"線形なので、十分な出力から内部状態を復元できてしまう弱さがある\")"
   },
   {
    "name": "ハッシュの雪崩効果をビットで見る",
    "code": "import hashlib\ndef bits(data): return \"\".join(f\"{b:08b}\" for b in hashlib.sha256(data).digest())\nfor s in [b\"hello\",b\"hellp\",b\"hello \"]:\n    h=hashlib.sha256(s).hexdigest()\n    print(s,h[:24],\"...\")\na,b=bits(b\"hello\"),bits(b\"hellp\")\ndiff=sum(1 for x,y in zip(a,b) if x!=y)\nprint(f\"1文字違いで256ビット中{diff}ビットが変化（約半分）\")\nprint(\"逆向きには計算できず、改ざん検出に使われる\")"
   },
   {
    "name": "Luhnチェックディジットで番号を検証",
    "code": "def luhn_ok(num):\n    total=0\n    for i,ch in enumerate(reversed(num)):\n        d=int(ch)\n        if i%2==1:\n            d*=2\n            if d>9: d-=9\n        total+=d\n    return total%10==0,total\nfor num in [\"4242424242424242\",\"4242424242424241\",\"79927398713\"]:\n    ok,total=luhn_ok(num)\n    print(num,\"合計\",total,\"→\",\"有効\" if ok else \"無効\")\nprint(\"1桁の打ち間違いと多くの入れ替えを検出できる仕組み\")"
   },
   {
    "name": "CRCでビット誤りを検出する",
    "code": "def crc(data,poly=0b10011):\n    crc=0\n    for byte in data:\n        crc^=byte<<4\n        for _ in range(8):\n            crc=((crc<<1)^poly) if crc&0x800 else crc<<1\n            crc&=0xFFF\n    return crc\nmsg=b\"HELLO\"\ncode=crc(msg)\nprint(\"メッセージ\",msg,\"CRC\",hex(code))\ndamaged=bytes([msg[0]^1])+msg[1:]\nprint(\"1ビット反転後のCRC\",hex(crc(damaged)),\"→ 不一致で誤り検出\")\nprint(\"訂正はできないが、再送を要求する判断には十分使える\")"
   },
   {
    "name": "ハミング(7,4)符号で1ビット誤りを訂正",
    "code": "data=[1,0,1,1]\n# 位置1,2,4にパリティ、3,5,6,7にデータ\ncode=[0]*7\ncode[2],code[4],code[5],code[6]=data\ncode[0]=code[2]^code[4]^code[6]\ncode[1]=code[2]^code[5]^code[6]\ncode[3]=code[4]^code[5]^code[6]\nprint(\"符号語:\",\"\".join(map(str,code)))\nreceived=code[:]; received[5]^=1\nprint(\"受信  :\",\"\".join(map(str,received)),\"(6番目が反転)\")\nsyn=sum((i+1) for i in range(7) if received[i] and False)\ns1=received[0]^received[2]^received[4]^received[6]\ns2=received[1]^received[2]^received[5]^received[6]\ns4=received[3]^received[4]^received[5]^received[6]\npos=s1+2*s2+4*s4\nprint(f\"シンドローム {s4}{s2}{s1} → 誤り位置{pos}\")\nreceived[pos-1]^=1\nprint(\"訂正後:\",\"\".join(map(str,received)),\"データ\",[received[2],received[4],received[5],received[6]])"
   },
   {
    "name": "2次元パリティで誤りの位置を特定",
    "code": "data=[[1,0,1,1],[0,1,1,0],[1,1,0,1]]\ngrid=[row+[sum(row)%2] for row in data]\ngrid.append([sum(grid[r][c] for r in range(3))%2 for c in range(5)])\nfor row in grid: print(row)\nreceived=[row[:] for row in grid]; received[1][2]^=1\nbad_rows=[r for r in range(4) if sum(received[r])%2]\nbad_cols=[c for c in range(5) if sum(received[r][c] for r in range(4))%2]\nprint(\"パリティ不一致の行\",bad_rows,\"列\",bad_cols)\nprint(f\"交点 ({bad_rows[0]},{bad_cols[0]}) が誤り位置。反転して訂正できる\")"
   },
   {
    "name": "リード・ソロモン風の消失訂正（GF(16)簡易版）",
    "code": "# 2つのデータから検査記号を作り、1つ欠けても復元する考え方\n# 法17の体で多項式 f(x)=a+bx を評価する方式\na,b=5,9; mod=17\npoints=[(x,(a+b*x)%mod) for x in [1,2,3,4]]\nprint(\"符号化した点:\",points)\n# x=2の点が欠けたとして、残り2点から直線を復元\n(x1,y1),(x2,y2)=points[0],points[2]\nslope=(y2-y1)*pow(x2-x1,-1,mod)%mod\nintercept=(y1-slope*x1)%mod\nprint(f\"復元した直線 f(x)={intercept}+{slope}x\")\nprint(\"欠けた点の値:\",(intercept+slope*2)%mod,\"(元は\",points[1][1],\")\")\nprint(\"QRコードやCDの誤り訂正も同じ多項式の発想\")"
   },
   {
    "name": "ハフマン符号を頻度から組み立てる",
    "code": "import heapq\nfreq={\"A\":45,\"B\":13,\"C\":12,\"D\":16,\"E\":9,\"F\":5}\nheap=[[f,[ch,\"\"]] for ch,f in freq.items()]\nheapq.heapify(heap)\nwhile len(heap)>1:\n    lo=heapq.heappop(heap); hi=heapq.heappop(heap)\n    for pair in lo[1:]: pair[1]=\"0\"+pair[1]\n    for pair in hi[1:]: pair[1]=\"1\"+pair[1]\n    heapq.heappush(heap,[lo[0]+hi[0]]+lo[1:]+hi[1:])\ncodes=sorted(heap[0][1:],key=lambda p:len(p[1]))\ntotal=sum(freq.values()); avg=0\nfor ch,code in codes:\n    avg+=freq[ch]/total*len(code)\n    print(ch,\"頻度\",freq[ch],\"符号\",code)\nprint(f\"平均符号長 {avg:.2f}ビット（固定長なら3ビット）\")"
   },
   {
    "name": "ランレングス圧縮の得意と苦手",
    "code": "def rle_encode(s):\n    out=[]; i=0\n    while i<len(s):\n        j=i\n        while j<len(s) and s[j]==s[i]: j+=1\n        out.append((s[i],j-i)); i=j\n    return out\nfor s in [\"AAAAABBBCCDAA\",\"ABCDEFGHIJ\",\"WWWWWWWWWWWWBWWWWWWWWWWWWBBB\"]:\n    enc=rle_encode(s)\n    print(s[:30],\"→\",enc,f\"({len(s)}文字→{len(enc)*2}単位)\")\nprint(\"同じ値が続く画像には強く、変化の多いデータでは膨らむ\")"
   },
   {
    "name": "LZ77辞書圧縮のトークン化",
    "code": "text=\"ABABCABABCABABXABABC\"\nwindow=12\ni=0; tokens=[]\nwhile i<len(text):\n    best=(0,0,\"\")\n    for start in range(max(0,i-window),i):\n        length=0\n        while i+length<len(text) and text[start+length]==text[i+length] and length<9:\n            length+=1\n        if length>best[1]: best=(i-start,length,text[i+length] if i+length<len(text) else \"\")\n    if best[1]>=3:\n        tokens.append(best); i+=best[1]+1\n    else:\n        tokens.append((0,0,text[i])); i+=1\nprint(\"原文:\",text)\nfor t in tokens: print(\"トークン(戻る距離,長さ,次の文字):\",t)\nprint(\"繰り返しを『前を参照』に置き換えるのがZIP等の土台\")"
   },
   {
    "name": "LZW圧縮で辞書が育つ様子",
    "code": "text=\"ABABABABAB\"\ntable={chr(i):i for i in range(65,91)}\ncodes=[]; w=\"\"\nfor c in text:\n    if w+c in table: w=w+c\n    else:\n        codes.append(table[w]); table[w+c]=len(table); w=c\ncodes.append(table[w])\nprint(\"原文:\",text)\nprint(\"符号列:\",codes)\nprint(\"追加された辞書:\",{k:v for k,v in table.items() if len(k)>1})\nprint(\"GIF画像の圧縮にも使われた方式\")"
   },
   {
    "name": "算術符号化で区間を狭めていく",
    "code": "probs={\"A\":0.5,\"B\":0.3,\"C\":0.2}\nmsg=\"ABAC\"\nlo,hi=0.0,1.0\nfor ch in msg:\n    width=hi-lo; start=lo\n    for symbol,p in probs.items():\n        if symbol==ch:\n            lo=start; hi=start+width*p; break\n        start+=width*p\n    print(f\"{ch} を読んで区間 [{lo:.5f}, {hi:.5f}) 幅{hi-lo:.5f}\")\ncode=(lo+hi)/2\nprint(f\"符号として区間内の数 {code:.5f} を送れば復号できる\")\nprint(\"1文字に1ビット未満を割り当てられるのが強み\")"
   },
   {
    "name": "モールス符号の木とタイミング",
    "code": "table={\".-\":\"A\",\"-...\":\"B\",\"-.-.\":\"C\",\"-..\":\"D\",\".\":\"E\",\"..-.\":\"F\",\"--.\":\"G\",\"....\":\"H\",\"..\":\"I\",\".---\":\"J\",\"-.-\":\"K\",\".-..\":\"L\",\"--\":\"M\",\"-.\":\"N\",\"---\":\"O\",\".--.\":\"P\",\"--.-\":\"Q\",\".-.\":\"R\",\"...\":\"S\",\"-\":\"T\",\"..-\":\"U\",\"...-\":\"V\",\".--\":\"W\",\"-..-\":\"X\",\"-.--\":\"Y\",\"--..\":\"Z\"}\nrev={v:k for k,v in table.items()}\nword=\"SOS HELP\"\nencoded=\" / \".join(\" \".join(rev[c] for c in part) for part in word.split())\nprint(word,\"→\",encoded)\ndecoded=\" \".join(\"\".join(table[s] for s in part.split()) for part in encoded.split(\" / \"))\nprint(\"復号:\",decoded)\nunit=1\nprint(f\"短点{unit}・長点{3*unit}・文字間{3*unit}・単語間{7*unit}単位時間\")\nprint(\"よく使うEが1短点、という頻度配慮が既に入っている\")"
   },
   {
    "name": "Base64を手作業で符号化・復号",
    "code": "alphabet=\"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/\"\ndata=b\"Man\"\nbits=\"\".join(f\"{b:08b}\" for b in data)\nprint(\"ビット列:\",bits)\nencoded=\"\".join(alphabet[int(bits[i:i+6],2)] for i in range(0,len(bits),6))\nprint(data,\"→\",encoded)\nfor s in [b\"Ma\",b\"M\"]:\n    bits=\"\".join(f\"{b:08b}\" for b in s)\n    while len(bits)%6: bits+=\"0\"\n    enc=\"\".join(alphabet[int(bits[i:i+6],2)] for i in range(0,len(bits),6))\n    enc+= \"=\"*((4-len(enc)%4)%4)\n    print(s,\"→\",enc,\"(=は長さ合わせのパディング)\")\nprint(\"3バイトが4文字になるため、サイズは約33%増える\")"
   },
   {
    "name": "UTF-8のバイト列構造を読み解く",
    "code": "for ch in [\"A\",\"あ\",\"漢\",\"😀\"]:\n    data=ch.encode(\"utf-8\")\n    print(ch,\"→\",data.hex(\" \"),\" \".join(f\"{b:08b}\" for b in data),f\"({len(data)}バイト)\")\nprint(\"先頭ビットのパターンでバイト数が分かる自己同期型の符号\")\nprint(\"0xxxxxxx=1バイト、110xxxxx=2、1110xxxx=3、11110xxx=4\")\ntext=\"こんにちは\"\nprint(text,\"文字数\",len(text),\"UTF-8バイト数\",len(text.encode()))\nprint(\"ASCII文字はそのまま1バイトで、古い文書と互換性がある\")"
   }
  ]
 },
 "py64": {
  "label": "アートと音：音楽の計算・変換",
  "items": [
   {
    "name": "【実用】音名から周波数とMIDI番号へ変換",
    "code": "# 12平均律: A4=440Hzを基準に半音ごとに 2^(1/12) 倍\nnames = [\"C\",\"C#\",\"D\",\"D#\",\"E\",\"F\",\"F#\",\"G\",\"G#\",\"A\",\"A#\",\"B\"]\nprint(\"音名  MIDI   周波数Hz\")\nfor midi in range(60, 73):\n    freq = 440 * 2 ** ((midi - 69) / 12)\n    name = names[midi % 12] + str(midi // 12 - 1)\n    print(f\"{name:4s}  {midi:4d}   {freq:8.2f}\")\nprint(\"半音上がるごとに約1.0595倍\")"
   },
   {
    "name": "【実用】純正律と平均律のずれをセントで比較",
    "code": "# セント=半音の1/100。純正律の単純な比と平均律を比べる\nimport math\nratios = [(\"長3度\",5/4,4),(\"完全4度\",4/3,5),(\"完全5度\",3/2,7),\n          (\"長6度\",5/3,9),(\"長7度\",15/8,11)]\nprint(\"音程    純正律cent 平均律cent  ずれ\")\nfor name, ratio, semis in ratios:\n    just = 1200 * math.log2(ratio)\n    equal = semis * 100\n    print(f\"{name:6s}  {just:8.1f}   {equal:6d}    {just-equal:+.1f}\")\nprint(\"完全5度はほぼ一致、長3度は14セントずれる\")"
   },
   {
    "name": "【実用】五線譜の上に音符を配置する",
    "code": "# 音の高さを五線の段位置へ写して音符を置く\nmelody = [\"E4\",\"G4\",\"C5\",\"B4\",\"A4\",\"G4\",\"E4\",\"D4\",\"C4\"]\nstep = {\"C\":0,\"D\":1,\"E\":2,\"F\":3,\"G\":4,\"A\":5,\"B\":6}\ndef pos(note):\n    return step[note[0]] + (int(note[1]) - 4) * 7\nrows = 13\nfor r in range(rows-1, -1, -1):\n    line = \"\"\n    for note in melody:\n        p = pos(note) - 2\n        line += \"●\" if p == r else (\"─\" if r % 2 == 0 and 0<=r<=8 else \" \")\n    print(line)\nprint(\" \".join(melody))"
   },
   {
    "name": "ピアノの鍵盤を白鍵と黒鍵で描く",
    "code": "# 黒鍵は白鍵の境目に、2つ・3つのグループで並ぶ\nwhite = [\"C\",\"D\",\"E\",\"F\",\"G\",\"A\",\"B\"] * 2 + [\"C\"]\nblack_after = {\"C\",\"D\",\"F\",\"G\",\"A\"}\ntop = \"\"\nfor i, w in enumerate(white[:-1]):\n    top += \"█\" if w in black_after else \" \"\n    top += \" \"\nprint(\"┌\" + \"┬\".join(\"─\"*3 for _ in white) + \"┐\")\ncells = []\nfor c in top[::2].ljust(len(white)):\n    cells.append(f\" {c}█\"[:3] if c != \" \" else \"   \")\nprint(\"│\" + \"│\".join(cells) + \"│\")\nprint(\"│\" + \"│\".join(f\" {w} \" for w in white) + \"│\")\nprint(\"└\" + \"┴\".join(\"─\"*3 for _ in white) + \"┘\")"
   },
   {
    "name": "【実用】コード名を解析して構成音を出す",
    "code": "# コード名（ルート＋種類）から構成音を計算する\nnames = [\"C\",\"C#\",\"D\",\"D#\",\"E\",\"F\",\"F#\",\"G\",\"G#\",\"A\",\"A#\",\"B\"]\nkinds = {\"\": [0,4,7], \"m\": [0,3,7], \"7\": [0,4,7,10],\n         \"m7\": [0,3,7,10], \"maj7\": [0,4,7,11], \"dim\": [0,3,6],\n         \"sus4\": [0,5,7], \"add9\": [0,4,7,14]}\ndef parse(chord):\n    root = chord[:2] if len(chord)>1 and chord[1]==\"#\" else chord[0]\n    kind = chord[len(root):]\n    base = names.index(root)\n    return [names[(base+i) % 12] for i in kinds[kind]]\nfor chord in [\"C\",\"Am\",\"G7\",\"Fmaj7\",\"Bdim\",\"Dsus4\",\"Cadd9\"]:\n    print(f\"{chord:6s} → {' '.join(parse(chord))}\")"
   },
   {
    "name": "【実用】ダイアトニックコードと進行をキーから生成",
    "code": "# 長音階の各音を土台に三和音を積むとダイアトニック\nscale = [0,2,4,5,7,9,11]\nalln = [\"C\",\"C#\",\"D\",\"D#\",\"E\",\"F\",\"F#\",\"G\",\"G#\",\"A\",\"A#\",\"B\"]\nkey = 7\nchords = []\nfor i in range(7):\n    notes = [alln[(key+scale[(i+j)%7]+12*((i+j)//7))%12]\n             for j in (0,2,4)]\n    chords.append(notes)\n    print(f\"{'I II III IV V VI VII'.split()[i]:4s} {' '.join(notes)}\")\nprint(\"王道進行 I-V-vi-IV:\",\n      \" → \".join(\"\".join(chords[i]) for i in (0,4,5,3)))"
   },
   {
    "name": "【実用】ユークリッドリズムで打点を均等に配る",
    "code": "# k回の打点をnステップへできるだけ均等に配る算法\ndef euclid(k, n):\n    pat, bucket = [], 0\n    for i in range(n):\n        bucket += k\n        if bucket >= n:\n            bucket -= n; pat.append(1)\n        else:\n            pat.append(0)\n    return pat\nfor k, n, label in [(3,8,\"キューバのトレシーリョ\"),\n                    (5,8,\"シンコペーション\"),\n                    (5,16,\"ファンク風\"),(7,12,\"アフロビート風\")]:\n    p = euclid(k, n)\n    print(f\"E({k},{n}) {label}: \"\n          + \"\".join(\"●\" if v else \"・\" for v in p))"
   },
   {
    "name": "3対4のポリリズムを最小公倍数の格子で表す",
    "code": "# 3連と4連が同時に鳴る位置を12分割で見る\nimport math\nlcm = math.lcm(3, 4)\nfor beats, label in [(3,\"3連符\"),(4,\"4連符\")]:\n    row = [\"・\"]*lcm\n    for i in range(beats):\n        row[i*lcm//beats] = \"●\"\n    print(label, \"\".join(row))\nprint(\"同時  \", \"\".join(\"★\" if i%4==0 and i%3==0 else \"・\"\n                        for i in range(lcm)))\nprint(f\"1小節を{lcm}分割すると両方を表せる\")"
   },
   {
    "name": "倍音を重ねて音色の波形を合成する",
    "code": "# 基音＋倍音の振幅比で音色が決まる（加算合成）\nimport math\nharmonics = [1.0, 0.5, 0.33, 0.25, 0.12]\nfor row in range(11):\n    line = \"\"\n    for col in range(57):\n        t = col / 57 * 2 * math.pi\n        v = sum(a*math.sin((i+1)*t)\n                for i,a in enumerate(harmonics)) / sum(harmonics)\n        line += \"*\" if round((1-v)/2*10) == row else \" \"\n    print(line)\nprint(\"倍音比:\", harmonics)"
   },
   {
    "name": "【実用】ADSRエンベロープの音量変化を描く",
    "code": "# 立ち上がり→減衰→持続→余韻の4区間で音量を決める\ndef adsr(t):\n    if t < 0.1: return t / 0.1\n    if t < 0.3: return 1 - 0.4*(t-0.1)/0.2\n    if t < 0.8: return 0.6\n    return max(0, 0.6*(1-(t-0.8)/0.2))\nfor row in range(10, -1, -1):\n    line = \"\"\n    for col in range(51):\n        v = adsr(col/50)\n        line += \"*\" if round(v*10) == row else \" \"\n    print(line)\nprint(\"A     D     S           R\")"
   },
   {
    "name": "【実用】2音の音程名・半音数・周波数比を判定",
    "code": "# 半音数から音程名と周波数比（平均律）を求める\nnames = [\"完全1度\",\"短2度\",\"長2度\",\"短3度\",\"長3度\",\"完全4度\",\n         \"増4度\",\"完全5度\",\"短6度\",\"長6度\",\"短7度\",\"長7度\",\"完全8度\"]\npairs = [(\"C\",\"E\",4),(\"C\",\"G\",7),(\"A\",\"C\",3),(\"D\",\"B\",9),(\"F\",\"B\",6)]\nfor a, b, semis in pairs:\n    ratio = 2 ** (semis/12)\n    print(f\"{a}→{b}: {names[semis]}（半音{semis}個）\"\n          f\" 周波数比 {ratio:.4f} 倍\")"
   },
   {
    "name": "長音階の旋法（モード）を回転で作る",
    "code": "# 同じ音の並びを始める位置だけずらすと旋法になる\n# 伴奏のコードが変わると雰囲気が変わる\nnotes = [\"C\",\"D\",\"E\",\"F\",\"G\",\"A\",\"B\"]\nmodes = [\"イオニアン\",\"ドリアン\",\"フリジアン\",\"リディアン\",\n         \"ミクソリディアン\",\"エオリアン\",\"ロクリアン\"]\nfor i, mode in enumerate(modes):\n    seq = notes[i:] + notes[:i]\n    print(f\"{mode:10s} {' '.join(seq)}\")\nprint(\"エオリアンは自然短音階と同じ並び\")"
   },
   {
    "name": "【実用】メロディーを移調する電卓",
    "code": "# 全音を同じ半音数だけずらす移調。♯表記で統一\nnames = [\"C\",\"C#\",\"D\",\"D#\",\"E\",\"F\",\"F#\",\"G\",\"G#\",\"A\",\"A#\",\"B\"]\nmelody = [\"C4\",\"E4\",\"G4\",\"A4\",\"G4\",\"E4\",\"D4\",\"C4\"]\ndef to_midi(n):\n    return names.index(n[:-1]) + (int(n[-1])+1)*12\ndef to_name(m):\n    return names[m % 12] + str(m//12 - 1)\nfor shift in (2, 5, -3):\n    moved = [to_name(to_midi(n)+shift) for n in melody]\n    print(f\"{shift:+d}半音: {' '.join(moved)}\")"
   },
   {
    "name": "旋律の逆行・反転・逆行反転を作る",
    "code": "# 十二音技法の変換: 順序逆転と音程の上下反転\nmelody = [60, 64, 67, 65, 69, 67]\nnames = [\"C\",\"C#\",\"D\",\"D#\",\"E\",\"F\",\"F#\",\"G\",\"G#\",\"A\",\"A#\",\"B\"]\nshow = lambda ms: \" \".join(names[m%12]+str(m//12-1) for m in ms)\nretro = melody[::-1]\ninvert = [melody[0] - (m - melody[0]) for m in melody]\nprint(\"原形      \", show(melody))\nprint(\"逆行      \", show(retro))\nprint(\"反転      \", show(invert))\nprint(\"逆行反転  \", show(invert[::-1]))"
   },
   {
    "name": "カノン（輪唱）を遅らせて重ねる楽譜表示",
    "code": "# 同じ旋律を2拍遅れで重ねるとカノンになる\nmelody = [\"ド\",\"レ\",\"ミ\",\"ファ\",\"ソ\",\"ファ\",\"ミ\",\"レ\"]\ndelay = 2\nfor voice in range(3):\n    row = [\"・\"]*(voice*delay) + melody\n    print(f\"声部{voice+1}:\", \" \".join(row))\nprint(\"同じ旋律が追いかけ合う\")\nprint(\"遅らせる拍数を変えると響きが変わる\")"
   },
   {
    "name": "【実用】コードからアルペジオのパターンを生成する",
    "code": "# 構成音を上行・下行・折り返しで並べ替える\nchord = [\"C4\",\"E4\",\"G4\",\"B4\"]\npatterns = {\n \"上行\": chord + chord,\n \"上行下行\": chord + chord[-2:0:-1],\n \"折り返し\": [chord[i] for i in (0,2,1,3,0,2,1,3)],\n \"低音先行\": [chord[0]] + chord[1:] + [chord[0]] + chord[1:],\n}\nfor name, seq in patterns.items():\n    print(f\"{name:6s}: {' '.join(seq)}\")"
   },
   {
    "name": "【実用】16ステップのドラムシーケンサーを組む",
    "code": "# 16分音符の格子にキック・スネア・ハットを置く\ntracks = {\n \"キック\":  [1,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,1,0],\n \"スネア\":  [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],\n \"ハット\":  [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1],\n \"クラップ\":[0,0,0,0, 1,0,0,1, 0,0,0,0, 1,0,0,0],\n}\nprint(\"        1 e + a 2 e + a 3 e + a 4 e + a\")\nfor name, pat in tracks.items():\n    print(f\"{name:6s}\", \" \".join(\"●\" if v else \"・\" for v in pat))"
   },
   {
    "name": "【実用】テンポから1拍・小節・曲全体の時間を計算",
    "code": "# BPM=1分間の拍数。秒への変換電卓\ndef show(bpm, beats_per_bar, bars):\n    sec_per_beat = 60 / bpm\n    bar = sec_per_beat * beats_per_bar\n    total = bar * bars\n    print(f\"BPM{bpm} {beats_per_bar}/4拍 {bars}小節: \"\n          f\"1拍{sec_per_beat:.2f}秒 小節{bar:.1f}秒 \"\n          f\"全体{int(total//60)}分{total%60:.0f}秒\")\nshow(60, 4, 32)\nshow(120, 4, 64)\nshow(90, 3, 48)\nshow(180, 4, 80)\nprint(\"16分音符1個 = 60/BPM/4 秒\")"
   },
   {
    "name": "弦の定在波で倍音の節と腹を見る",
    "code": "# 両端固定の弦は半波長の整数倍だけ振動できる\nimport math\nfor n in range(1, 5):\n    line = \"\"\n    for col in range(49):\n        x = col / 48\n        v = math.sin(n * math.pi * x)\n        line += \"●\" if abs(v) < 0.08 else (\"╱\" if v > 0 else \"╲\")\n    print(f\"第{n}倍音 {line}\")\nprint(\"●=節（動かない点）。倍音ほど節が増える\")"
   },
   {
    "name": "【実用】2つの音のうなり周波数を計算する",
    "code": "# 近い周波数を重ねると差の速さで音量がうねる\nimport math\nf1, f2 = 440, 444\nprint(f\"{f1}Hz と {f2}Hz → うなり {abs(f2-f1)}回/秒\")\nfor row in range(9):\n    line = \"\"\n    for col in range(57):\n        t = col / 57 * 0.5\n        v = (math.sin(2*math.pi*f1*t) +\n             math.sin(2*math.pi*f2*t)) / 2\n        env = abs(math.cos(math.pi*(f2-f1)*t))\n        line += \"*\" if abs(abs(v)-env) < 0.12 and \\\n                round((1-v)/2*8) == row else \" \"\n    print(line)\nprint(\"調律ではうなりが消えるまで合わせる\")"
   },
   {
    "name": "【実用】ピアノロールでメロディーの高さと長さを表示",
    "code": "# 横=時間、縦=音高。バーの長さが音の長さ\nnotes = [(\"E5\",0,2),(\"D5\",2,1),(\"C5\",3,1),(\"D5\",4,2),\n         (\"E5\",6,2),(\"E5\",8,2),(\"D5\",10,2),(\"C5\",12,4)]\npitches = [\"E5\",\"D5\",\"C5\"]\nfor p in pitches:\n    row = [\".\"]*16\n    for name,start,length in notes:\n        if name == p:\n            for i in range(start,start+length):\n                row[i] = \"█\"\n    print(p, \"\".join(row))\nprint(\"   0123456789abcdef（16分音符単位）\")"
   },
   {
    "name": "【実用】デシベルと音の強さの換算電卓",
    "code": "# dBは対数。+10dBで強さ10倍、音圧は約3.16倍\nprint(\"変化dB  強さの倍率  音圧の倍率  聞こえ方\")\nfor db in (-20,-10,-6,-3,0,3,6,10,20):\n    power = 10 ** (db/10)\n    pressure = 10 ** (db/20)\n    feel = \"約2倍に聞こえる\" if db==10 else \\\n           \"約半分に聞こえる\" if db==-10 else \"\"\n    print(f\"{db:+5d}   {power:9.3f}   {pressure:8.3f}   {feel}\")\nprint(\"距離が2倍になると約-6dB\")"
   },
   {
    "name": "【実用】五度圏で調号（シャープ・フラット数）を求める",
    "code": "# 完全5度ずつ上がるとシャープが1つずつ増える\norder = [\"C\",\"G\",\"D\",\"A\",\"E\",\"B\",\"F#\",\"C#\"]\nflats = [\"F\",\"Bb\",\"Eb\",\"Ab\",\"Db\",\"Gb\",\"Cb\"]\nprint(\"シャープ系:\")\nfor i, key in enumerate(order):\n    print(f\"  {key:3s}長調: ♯{i}個\")\nprint(\"フラット系:\")\nfor i, key in enumerate(flats, 1):\n    print(f\"  {key:3s}長調: ♭{i}個\")\nprint(\"短調は平行長調と同じ調号（例: Am は♯♭なし）\")"
   },
   {
    "name": "【実用】ギターのフレット位置を弦長から計算",
    "code": "# フレット位置 = 弦長×(1-2^(-n/12))。12フレットで半分\nscale = 648\nprint(\"フレット ナットからmm  前フレットとの間隔\")\nprev = 0\nfor n in range(1, 13):\n    pos = scale * (1 - 2 ** (-n/12))\n    print(f\"{n:5d}    {pos:8.1f}      {pos-prev:6.1f}\")\n    prev = pos\nprint(f\"12フレット={scale/2:.0f}mm（弦長のちょうど半分）\")"
   },
   {
    "name": "【実用】音符の長さを小節へ詰めるリズム割り付け",
    "code": "# 4/4小節（全音符=1）に音符を順に詰める貪欲法\nnotes = [(\"四分\",1/4),(\"八分\",1/8),(\"八分\",1/8),(\"二分\",1/2),\n         (\"付点二分\",3/4),(\"四分\",1/4),(\"十六分\",1/16),\n         (\"十六分\",1/16),(\"八分\",1/8),(\"二分\",1/2)]\nbar, bars = [], []\nused = 0\nfor name, length in notes:\n    if used + length > 1:\n        bars.append(bar); bar, used = [], 0\n    bar.append(name); used += length\n    if used == 1:\n        bars.append(bar); bar, used = [], 0\nif bar: bars.append(bar)\nfor i, b in enumerate(bars, 1):\n    print(f\"{i}小節目: {' + '.join(b)}\")"
   }
  ]
 },
 "py65": {
  "label": "アートと音：色・光・画像の計算・変換",
  "items": [
   {
    "name": "【実用】RGBをグレースケール輝度へ変換",
    "code": "# 人の目は緑に敏感なので重み付き平均を使う\ncolors = [(\"赤\",(255,0,0)),(\"緑\",(0,255,0)),(\"青\",(0,0,255)),\n          (\"黄\",(255,255,0)),(\"空色\",(80,180,255)),\n          (\"肌色\",(240,200,170))]\nramp = \" .:-=+*#%@\"\nfor name,(r,g,b) in colors:\n    y = 0.299*r + 0.587*g + 0.114*b\n    bar = ramp[min(9,int(y/256*10))]*20\n    print(f\"{name:4s} RGB({r:3d},{g:3d},{b:3d}) 輝度{y:6.1f} {bar}\")\nprint(\"同じ255でも緑が一番明るく見える\")"
   },
   {
    "name": "【実用】大津の方法で自動的に二値化のしきい値を決める",
    "code": "# クラス間分散が最大になるしきい値を全探索する\nimg = [[30,40,35,200,210,190],[45,35,50,220,200,205],\n       [38,42,33,195,215,200],[200,210,190,40,35,45],\n       [205,195,220,38,42,36],[190,200,210,45,33,40]]\nflat = [v for row in img for v in row]\nbest_t, best_v = 0, -1\nfor t in range(256):\n    lo = [v for v in flat if v <= t]\n    hi = [v for v in flat if v > t]\n    if not lo or not hi: continue\n    var = len(lo)*len(hi)*(sum(lo)/len(lo)-sum(hi)/len(hi))**2\n    if var > best_v: best_v, best_t = var, t\nprint(f\"自動で決まったしきい値: {best_t}\")\nfor row in img:\n    print(\"\".join(\"██\" if v>best_t else \"  \" for v in row))"
   },
   {
    "name": "【実用】HSVで色相だけ回して色違いを作る",
    "code": "# RGB→HSVにし、色相Hだけずらして戻す\nimport colorsys\nbase = (0.9, 0.25, 0.2)\nh,s,v = colorsys.rgb_to_hsv(*base)\nprint(f\"元の色 RGB{tuple(round(c*255) for c in base)} \"\n      f\"H={h*360:.0f}度 S={s:.2f} V={v:.2f}\")\nfor shift in (0,60,120,180,240,300):\n    r,g,b = colorsys.hsv_to_rgb((h+shift/360)%1, s, v)\n    hexcol = \"#%02X%02X%02X\" % (round(r*255),round(g*255),round(b*255))\n    print(f\"+{shift:3d}度 → {hexcol} RGB({round(r*255)},\"\n          f\"{round(g*255)},{round(b*255)})\")"
   },
   {
    "name": "【実用】ガンマ補正で明るさの見え方を直す",
    "code": "# ディスプレイの特性に合わせ 値^(1/γ) で補正する\n# 写真の暗部を持ち上げるときにも使う\nprint(\"入力  γ=1.0  γ=1.8  γ=2.2\")\nfor v in range(0,256,32):\n    row = [round(255*(v/255)**(1/g)) for g in (1.0,1.8,2.2)]\n    print(f\"{v:4d}  {row[0]:5d}  {row[1]:5d}  {row[2]:5d}\")\nprint(\"暗い部分ほど持ち上がるのが分かる\")\nprint(\"sRGBの標準ガンマは約2.2\")"
   },
   {
    "name": "【実用】ヒストグラム平坦化でコントラストを広げる",
    "code": "# 累積分布を使って明るさの偏りを均す\nimg = [50,55,60,58,52,90,95,100,92,88,150,160,155,200,210]\nhist = [0]*256\nfor v in img: hist[v] += 1\ncdf, total = [], 0\nfor c in hist:\n    total += c; cdf.append(total)\ntable = [round(cdf[v]/len(img)*255) for v in range(256)]\nprint(\"変換前:\", img)\nprint(\"変換後:\", [table[v] for v in img])\nprint(\"狭い範囲に固まっていた値が全体へ広がる\")"
   },
   {
    "name": "【実用】ボックスブラーで画像をぼかす（畳み込み）",
    "code": "# 周囲3x3の平均を取る畳み込みフィルタ\nimg = [[0]*9 for _ in range(7)]\nfor y in range(2,5):\n    for x in range(3,6): img[y][x] = 255\ndef show(m,label):\n    print(label)\n    ramp = \" .:-=+*#%@\"\n    for row in m:\n        print(\"\".join(ramp[min(9,v*10//256)]*2 for v in row))\nshow(img,\"元画像\")\nout = [[0]*9 for _ in range(7)]\nfor y in range(7):\n    for x in range(9):\n        vals = [img[yy][xx] for yy in range(max(0,y-1),min(7,y+2))\n                for xx in range(max(0,x-1),min(9,x+2))]\n        out[y][x] = sum(vals)//len(vals)\nshow(out,\"ぼかした後\")"
   },
   {
    "name": "シャープ化カーネルで輪郭を強調する",
    "code": "# 中心を強め周囲を引くカーネルで鮮鋭化する\nimg = [[80,80,80,160,160,160,160]] * 4\nimg = [row[:] for row in img]\nkernel = [[0,-1,0],[-1,5,-1],[0,-1,0]]\nout = []\nfor y in range(4):\n    row = []\n    for x in range(7):\n        total = 0\n        for dy in (-1,0,1):\n            for dx in (-1,0,1):\n                yy = min(3,max(0,y+dy)); xx = min(6,max(0,x+dx))\n                total += img[yy][xx]*kernel[dy+1][dx+1]\n        row.append(max(0,min(255,total)))\n    out.append(row)\nprint(\"元画像（左80 右160）→ シャープ化後\")\nfor row in out:\n    print(\" \".join(f\"{v:3d}\" for v in row))\nprint(\"境界で80→0、160→240と差が強調される\")"
   },
   {
    "name": "【実用】Sobelフィルタでエッジを検出する",
    "code": "# 横・縦方向の変化量から輪郭の強さを求める\nimport math\nimg = [[0,0,0,0,0,0,0],[0,200,200,200,0,0,0],\n       [0,200,200,200,0,0,0],[0,200,200,200,0,0,0],\n       [0,0,0,0,0,0,0]]\ngx_k = [[-1,0,1],[-2,0,2],[-1,0,1]]\ngy_k = [[-1,-2,-1],[0,0,0],[1,2,1]]\nfor y in range(1,4):\n    line = \"\"\n    for x in range(1,6):\n        gx = sum(img[y+dy][x+dx]*gx_k[dy+1][dx+1]\n                 for dy in (-1,0,1) for dx in (-1,0,1))\n        gy = sum(img[y+dy][x+dx]*gy_k[dy+1][dx+1]\n                 for dy in (-1,0,1) for dx in (-1,0,1))\n        mag = math.hypot(gx,gy)\n        line += \"██\" if mag > 300 else \"  \"\n    print(line)\nprint(\"四角の輪郭だけが残る\")"
   },
   {
    "name": "【実用】モザイク処理でブロック平均に置き換える",
    "code": "# ブロックごとに平均色で塗りつぶすとモザイクになる\nimg = [[(x*28+y*10)%256 for x in range(12)] for y in range(8)]\nramp = \" .:-=+*#%@\"\nprint(\"元画像\")\nfor row in img:\n    print(\"\".join(ramp[min(9,v*10//256)] for v in row))\nprint(\"4x4モザイク\")\nfor by in range(0,8,4):\n    line = \"\"\n    for bx in range(0,12,4):\n        vals = [img[y][x] for y in range(by,by+4)\n                for x in range(bx,bx+4)]\n        avg = sum(vals)//len(vals)\n        line += ramp[min(9,avg*10//256)]*4\n    for _ in range(4): print(line)"
   },
   {
    "name": "【実用】画像の90度回転と左右反転の座標変換",
    "code": "# 回転は座標の入れ替え＋反転で表せる\nimg = [list(r) for r in [\"ABC.\",\"DE..\",\"F...\"]]\ndef show(m,label):\n    print(label)\n    for row in m: print(\"\".join(row))\nshow(img,\"元画像\")\nrot = [[img[len(img)-1-x][y] for x in range(len(img))]\n       for y in range(len(img[0]))]\nshow(rot,\"右へ90度回転\")\nflip = [row[::-1] for row in img]\nshow(flip,\"左右反転\")"
   },
   {
    "name": "【実用】アスペクト比を保ってリサイズ寸法を計算",
    "code": "# 長辺を指定したときの短辺と、切り抜き量を出す\ndef fit(w,h,max_w,max_h):\n    scale = min(max_w/w, max_h/h)\n    return round(w*scale), round(h*scale), scale\nfor w,h in [(4000,3000),(1920,1080),(1080,1920),(800,800)]:\n    nw,nh,s = fit(w,h,1280,720)\n    print(f\"{w}x{h} → 1280x720枠内: {nw}x{nh}（{s:.1%}に縮小）\")\nprint(\"16:9に切り抜く場合: 4000x3000 → 4000x2250\"\n      f\"（上下{3000-2250}px切り捨て）\")"
   },
   {
    "name": "【実用】クロマキー合成で緑背景を別の景色に替える",
    "code": "# 緑が強い画素を背景画像の画素へ置き換える\nfg = [[(0,200,0),(0,210,10),(240,200,170),(0,190,0)],\n      [(10,205,0),(220,60,60),(220,60,60),(0,200,20)],\n      [(0,195,5),(60,60,200),(60,60,200),(5,205,0)]]\nbg = [[\"空\",\"空\",\"雲\",\"空\"],[\"山\",\"山\",\"山\",\"山\"],\n      [\"海\",\"海\",\"海\",\"海\"]]\nfor y in range(3):\n    row = []\n    for x in range(4):\n        r,g,b = fg[y][x]\n        is_green = g > 150 and g > r+50 and g > b+50\n        row.append(bg[y][x] if is_green else \"人\")\n    print(\" \".join(row))"
   },
   {
    "name": "【実用】アルファブレンドで2色を混ぜる計算",
    "code": "# 結果 = 前景×α + 背景×(1-α)\ndef blend(fg,bg,alpha):\n    return tuple(round(f*alpha+b*(1-alpha))\n                 for f,b in zip(fg,bg))\nfg, bg = (255,80,40), (30,60,200)\nfor alpha in (0,0.25,0.5,0.75,1.0):\n    c = blend(fg,bg,alpha)\n    print(f\"α={alpha:.2f} → RGB{c} \"\n          f\"#{c[0]:02X}{c[1]:02X}{c[2]:02X}\")"
   },
   {
    "name": "【実用】ポスタリゼーションで色数を減らす計算",
    "code": "# 値の段階を粗く量子化すると色数が減る\ndef posterize(v, levels):\n    step = 255/(levels-1)\n    return round(round(v/step)*step)\nvals = [0,40,90,130,170,215,255]\nfor levels in (2,4,8):\n    print(f\"{levels}階調:\", [posterize(v,levels) for v in vals])\nprint(\"RGB各4階調なら 4^3=64色、8階調なら512色\")"
   },
   {
    "name": "誤差拡散ディザリングで2値でも濃淡を表す",
    "code": "# 丸め誤差を隣へ配ると中間の濃さに見える\nimg = [[x/23*255 for x in range(24)] for _ in range(8)]\nfor y in range(8):\n    line = \"\"\n    for x in range(24):\n        old = img[y][x]\n        new = 255 if old > 127 else 0\n        line += \"██\" if new else \"  \"\n        err = old - new\n        if x+1 < 24: img[y][x+1] += err*7/16\n        if y+1 < 8:\n            if x > 0: img[y+1][x-1] += err*3/16\n            img[y+1][x] += err*5/16\n            if x+1 < 24: img[y+1][x+1] += err*1/16\n    print(line)\nprint(\"白黒2色だけでグラデーションに見える\")"
   },
   {
    "name": "【実用】メディアンフィルタでごま塩ノイズを除く",
    "code": "# 3x3の中央値は外れ値（ノイズ）に強い\nimg = [[100,102,98,101,255],[99,101,0,100,102],\n       [100,98,101,99,100],[255,100,102,98,101],\n       [101,99,100,102,0]]\nout = []\nfor y in range(5):\n    row = []\n    for x in range(5):\n        vals = sorted(img[yy][xx]\n            for yy in range(max(0,y-1),min(5,y+2))\n            for xx in range(max(0,x-1),min(5,x+2)))\n        row.append(vals[len(vals)//2])\n    out.append(row)\nprint(\"ノイズ入り → 除去後\")\nfor a,b in zip(img,out):\n    print(a,\"→\",b)"
   },
   {
    "name": "膨張と収縮（モルフォロジー）で形を変える",
    "code": "# 膨張=近傍に1つでもあれば塗る、収縮=全部あれば塗る\nimg = [list(r) for r in [\".....\",\".##..\",\".###.\",\"..#..\",\".....\"]]\ndef morph(m, mode):\n    out = []\n    for y in range(5):\n        row = \"\"\n        for x in range(5):\n            nb = [m[yy][xx] for yy in range(max(0,y-1),min(5,y+2))\n                  for xx in range(max(0,x-1),min(5,x+2))]\n            hit = any(c==\"#\" for c in nb) if mode==\"膨張\" \\\n                  else all(c==\"#\" for c in nb)\n            row += \"#\" if hit else \".\"\n        out.append(row)\n    return out\nfor label, m in [(\"元\",img),(\"膨張\",morph(img,\"膨張\")),\n                 (\"収縮\",morph(img,\"収縮\"))]:\n    print(label)\n    for row in m: print(row)"
   },
   {
    "name": "【実用】連結成分ラベリングで物体の個数を数える",
    "code": "# つながった画素の集まりに番号を付けて数える\nimg = [list(r) for r in [\"##...#\",\"##...#\",\"...##.\",\n                          \".#....\",\".##..#\",\"....##\"]]\nlabel = [[0]*6 for _ in range(6)]\ncount = 0\nfor y in range(6):\n    for x in range(6):\n        if img[y][x]==\"#\" and label[y][x]==0:\n            count += 1\n            stack = [(x,y)]\n            while stack:\n                cx,cy = stack.pop()\n                if not(0<=cx<6 and 0<=cy<6): continue\n                if img[cy][cx]!=\"#\" or label[cy][cx]: continue\n                label[cy][cx] = count\n                stack += [(cx+1,cy),(cx-1,cy),(cx,cy+1),(cx,cy-1)]\nfor row in label:\n    print(\"\".join(str(v) if v else \".\" for v in row))\nprint(f\"物体の数: {count}個\")"
   },
   {
    "name": "【実用】RGB・HEX・HSL・CMYK相互変換電卓",
    "code": "# 印刷はCMYK、画面はRGB、指定はHEX/HSLが便利\nimport colorsys\ndef convert(r,g,b):\n    hexcol = f\"#{r:02X}{g:02X}{b:02X}\"\n    h,l,s = colorsys.rgb_to_hls(r/255,g/255,b/255)\n    k = 1 - max(r,g,b)/255\n    if k == 1: c=m=y=0\n    else:\n        c = (1-r/255-k)/(1-k); m = (1-g/255-k)/(1-k)\n        y = (1-b/255-k)/(1-k)\n    print(f\"RGB({r},{g},{b}) {hexcol} \"\n          f\"HSL({h*360:.0f},{s:.0%},{l:.0%}) \"\n          f\"CMYK({c:.0%},{m:.0%},{y:.0%},{k:.0%})\")\nconvert(255,128,0); convert(30,144,255)\nconvert(60,179,113); convert(128,128,128)"
   },
   {
    "name": "【実用】文字と背景のコントラスト比を計算（WCAG）",
    "code": "# 相対輝度の比。4.5以上で読みやすいとされる\ndef lum(rgb):\n    def f(c):\n        c = c/255\n        return c/12.92 if c <= 0.03928 else ((c+0.055)/1.055)**2.4\n    r,g,b = (f(c) for c in rgb)\n    return 0.2126*r + 0.7152*g + 0.0722*b\ndef ratio(a,b):\n    la,lb = lum(a),lum(b)\n    return (max(la,lb)+0.05)/(min(la,lb)+0.05)\npairs = [(\"黒文字/白背景\",(0,0,0),(255,255,255)),\n         (\"灰文字/白背景\",(150,150,150),(255,255,255)),\n         (\"白文字/青背景\",(255,255,255),(30,100,200)),\n         (\"黄文字/白背景\",(240,220,0),(255,255,255))]\nfor name,fg,bg in pairs:\n    r = ratio(fg,bg)\n    print(f\"{name}: {r:.2f}:1 {'合格' if r>=4.5 else '読みにくい'}\")"
   },
   {
    "name": "【実用】印刷サイズと解像度（DPI・ピクセル・cm）換算",
    "code": "# ピクセル数 = cm ÷ 2.54 × DPI\ndef show(cm_w, cm_h, dpi):\n    px_w = round(cm_w/2.54*dpi); px_h = round(cm_h/2.54*dpi)\n    print(f\"{cm_w}x{cm_h}cm @{dpi}dpi → {px_w}x{px_h}px\"\n          f\"（{px_w*px_h/1e6:.1f}メガピクセル）\")\nshow(10,15,300); show(21,29.7,300); show(21,29.7,150)\nprint(f\"4000x3000px @300dpi → {4000/300*2.54:.1f}x\"\n      f\"{3000/300*2.54:.1f}cm\")\nprint(f\"画面表示の目安 96dpi: 1920px = {1920/96*2.54:.1f}cm\")"
   },
   {
    "name": "【実用】用紙サイズと写真プリントの必要ピクセル",
    "code": "# A判は半分に切ると次のサイズ、面積比は√2\nimport math\nprint(\"用紙   寸法mm      300dpi必要px\")\npapers = [(\"A3\",297,420),(\"A4\",210,297),(\"A5\",148,210),\n          (\"B4\",257,364),(\"L判写真\",89,127),(\"2L判写真\",127,178)]\nfor name,w,h in papers:\n    print(f\"{name:8s} {w:3d}x{h:3d}   \"\n          f\"{round(w/25.4*300)}x{round(h/25.4*300)}\")\nprint(f\"A4の面積比 縦/横 = {297/210:.3f} ≒ √2={math.sqrt(2):.3f}\")"
   },
   {
    "name": "【実用】画像ファイル容量の見積もり計算",
    "code": "# 非圧縮容量 = 幅×高さ×色深度。圧縮率は形式で違う\ndef show(w,h,label):\n    raw = w*h*3\n    print(f\"{label} {w}x{h}: 非圧縮{raw/1e6:.1f}MB \"\n          f\"JPEG目安{raw/12/1e6:.2f}MB PNG目安{raw/2.5/1e6:.1f}MB\")\nshow(4000,3000,\"スマホ写真\")\nshow(1920,1080,\"フルHD画面\")\nshow(800,600,\"Web用小画像\")\nprint(\"16bitカラーなら非圧縮は2倍、グレースケールは1/3\")\nprint(f\"動画1分(30fpsフルHD非圧縮): \"\n      f\"{1920*1080*3*30*60/1e9:.1f}GB\")"
   },
   {
    "name": "【実用】スネルの法則で光の屈折角を計算",
    "code": "# n1·sinθ1 = n2·sinθ2。水やガラスで光が曲がる\nimport math\ndef refract(n1,n2,deg):\n    s = n1*math.sin(math.radians(deg))/n2\n    if s > 1: return None\n    return math.degrees(math.asin(s))\nfor name,n in [(\"水\",1.33),(\"ガラス\",1.52),(\"ダイヤモンド\",2.42)]:\n    out = refract(1.0,n,45)\n    print(f\"空気→{name} 入射45度 → 屈折{out:.1f}度\")\ncrit = math.degrees(math.asin(1/1.33))\nprint(f\"水中から空気への臨界角: {crit:.1f}度\"\n      \"（これより浅いと全反射）\")"
   },
   {
    "name": "【実用】色温度とピーク波長（ウィーンの変位則）",
    "code": "# 熱い物体ほど短い波長（青い光）を強く出す\ndef show(kelvin,label):\n    peak_nm = 2.898e6/kelvin\n    print(f\"{label:12s} {kelvin:6d}K ピーク波長{peak_nm:7.0f}nm\")\nshow(2700,\"電球色\"); show(4000,\"白色LED\")\nshow(5500,\"昼光色\"); show(6500,\"曇天の空\")\nshow(5800,\"太陽表面\"); show(10000,\"青白い星\")\nprint(\"可視光は約380〜780nm。電球は赤外線がピーク\")"
   }
  ]
 },
 "py66": {
  "label": "数学の不思議：数列・関数・グラフ",
  "items": [
   {
    "name": "カタラン数と括弧の付け方",
    "code": "c=[1]\nfor n in range(1,9):\n    c.append(sum(c[i]*c[n-1-i] for i in range(n)))\nprint(\"カタラン数:\",c)\nprint(\"n組の括弧の正しい付け方、木の形、山の登り降りが同じ数になる\")\n# 括弧列を実際に列挙して数と合うか確認\ndef gen(opened,closed,s,out,n):\n    if len(s)==2*n: out.append(s); return\n    if opened<n: gen(opened+1,closed,s+\"(\",out,n)\n    if closed<opened: gen(opened,closed+1,s+\")\",out,n)\nout=[]; gen(0,0,\"\",out,4)\nprint(\"4組の括弧列\",len(out),\"通り:\",\" \".join(out))"
   },
   {
    "name": "ハノイの塔の移動列と手数",
    "code": "moves=[]\ndef hanoi(n,src,dst,aux):\n    if n==0: return\n    hanoi(n-1,src,aux,dst); moves.append(f\"{n}番を{src}→{dst}\"); hanoi(n-1,aux,dst,src)\nhanoi(4,\"A\",\"C\",\"B\")\nfor i,m in enumerate(moves,1): print(i,m)\nprint(\"4枚で\",len(moves),\"手 = 2^4-1\")\nfor n in [10,20,64]:\n    print(f\"{n}枚なら {2**n-1:,}手\")\nprint(\"64枚を1秒1手で動かすと約5845億年かかる\")"
   },
   {
    "name": "グレイコードは1ビットだけ変化する",
    "code": "for i in range(16):\n    g=i^(i>>1)\n    prev=(i-1)^((i-1)>>1) if i else g\n    diff=bin(g^prev).count(\"1\") if i else 0\n    print(f\"{i:2} 通常{i:04b} グレイ{g:04b} 変化ビット{diff}\")\nprint(\"回転センサーなどで読み違いを減らすために使われる\")\nprint(\"通常の2進数では7→8で4ビット同時に変わり、読み違いの元になる\")\nprint(\"ロータリーエンコーダの角度読み取りで実用されている\")"
   },
   {
    "name": "レカマン数列の気まぐれな歩み",
    "code": "seq=[0]; seen={0}\nfor n in range(1,31):\n    cand=seq[-1]-n\n    nxt=cand if cand>0 and cand not in seen else seq[-1]+n\n    seq.append(nxt); seen.add(nxt)\nprint(seq)\nprint(\"引けたら引く、ダメなら足す。単純な規則なのに予測しにくい\")\nprint(\"最大値\",max(seq),\"まだ出ていない最小の正整数\",min(set(range(1,60))-seen))"
   },
   {
    "name": "見て言い数列（ルックアンドセイ）",
    "code": "s=\"1\"\nfor step in range(9):\n    print(len(s),s)\n    out=\"\"; i=0\n    while i<len(s):\n        j=i\n        while j<len(s) and s[j]==s[i]: j+=1\n        out+=str(j-i)+s[i]; i=j\n    s=out\nprint(\"桁数は約1.303倍ずつ増える（コンウェイ定数）\")\nprint(\"数字の4以上は決して現れない\")"
   },
   {
    "name": "トゥエ・モース数列の自己相似",
    "code": "s=\"0\"\nfor _ in range(6):\n    s=s+\"\".join(\"1\" if c==\"0\" else \"0\" for c in s)\n    print(len(s),s)\nprint(\"0の個数\",s.count(\"0\"),\"1の個数\",s.count(\"1\"))\nprint(\"同じ塊が3回連続する部分を持たない不思議な数列\")\nprint(\"偶数番目だけ拾うと元の数列が再び現れる自己相似構造\")\nprint(\"チェスの公平な手番配分（プロー・トゥエ列）にも応用される\")"
   },
   {
    "name": "ロジスティック写像の分岐図",
    "code": "# x -> r x (1-x)。rを増やすと周期倍化からカオスへ\nfor ri in range(25,41):\n    r=ri/10; x=0.5\n    for _ in range(200): x=r*x*(1-x)\n    row=[\" \"]*60\n    for _ in range(60):\n        x=r*x*(1-x); row[min(59,int(x*60))]=\"*\"\n    print(f\"r={r:.1f} \"+\"\".join(row))\nprint(\"r=3.57付近からカオス。単純な式が複雑さを生む\")"
   },
   {
    "name": "ニュートン法で平方根へ急接近",
    "code": "target=2; x=1.0\nfor i in range(7):\n    print(f\"{i}回目 x={x:.12f} 誤差{x-target**.5:+.2e}\")\n    x=(x+target/x)/2\nprint(\"正しい桁数がほぼ倍々に増える（2次収束）\")\n# 3次方程式 x^3-x-2=0 にも同じ方法\nx=1.5\nfor i in range(5):\n    x=x-(x**3-x-2)/(3*x*x-1); print(f\"方程式の解へ {x:.10f}\")"
   },
   {
    "name": "数値積分：台形則とシンプソン則の誤差",
    "code": "import math\nf=lambda x: math.sin(x); exact=2.0  # 0からπ\nfor n in [4,8,16,32,64]:\n    h=math.pi/n\n    trap=h*(0.5*f(0)+sum(f(i*h) for i in range(1,n))+0.5*f(math.pi))\n    simp=h/3*(f(0)+f(math.pi)+sum((4 if i%2 else 2)*f(i*h) for i in range(1,n)))\n    print(f\"分割{n:3} 台形誤差{abs(trap-exact):.2e} シンプソン誤差{abs(simp-exact):.2e}\")\nprint(\"シンプソン則は放物線で近似するため桁違いに速い\")"
   },
   {
    "name": "中心差分で微分近似と誤差の谷",
    "code": "import math\nf=math.sin; x=1.0; exact=math.cos(x)\nfor k in range(1,13):\n    h=10**(-k)\n    approx=(f(x+h)-f(x-h))/(2*h)\n    print(f\"h=1e-{k:2} 近似{approx:.12f} 誤差{abs(approx-exact):.2e}\")\nprint(\"hを小さくしすぎると丸め誤差で逆に悪化する\")\nprint(\"前進差分より中心差分の方が誤差の減り方が速い\")"
   },
   {
    "name": "テイラー級数でsinとeを組み立てる",
    "code": "import math\nx=1.0; total=0\nfor n in range(8):\n    term=(-1)**n*x**(2*n+1)/math.factorial(2*n+1); total+=term\n    print(f\"{n+1}項まで {total:.10f} 誤差{abs(total-math.sin(x)):.2e}\")\ntotal=0\nfor n in range(12):\n    total+=1/math.factorial(n)\nprint(f\"e の級数和 {total:.12f}（真値{math.e:.12f}）\")"
   },
   {
    "name": "フーリエ級数で矩形波を作る",
    "code": "import math\ndef square(x,terms):\n    return sum(4/(math.pi*(2*k-1))*math.sin((2*k-1)*x) for k in range(1,terms+1))\nfor terms in [1,3,10,50]:\n    vals=[square(x,terms) for x in [0.5,1.0,1.5]]\n    print(f\"{terms}項: \"+\" \".join(f\"{v:.3f}\" for v in vals)+\"  (目標は1)\")\n# ギブス現象: 跳びの近くで約9%はみ出す\npeak=max(square(i/1000,50) for i in range(1,500))\nprint(f\"跳び付近の最大値 {peak:.3f}（項を増やしても約1.18に残る）\")"
   },
   {
    "name": "ラグランジュ補間とルンゲ現象",
    "code": "def interp(xs,ys,x):\n    total=0\n    for i in range(len(xs)):\n        term=ys[i]\n        for j in range(len(xs)):\n            if i!=j: term*=(x-xs[j])/(xs[i]-xs[j])\n        total+=term\n    return total\nf=lambda x:1/(1+25*x*x)\nfor n in [5,9,13]:\n    xs=[-1+2*i/(n-1) for i in range(n)]; ys=[f(v) for v in xs]\n    err=max(abs(interp(xs,ys,-1+2*i/200)-f(-1+2*i/200)) for i in range(201))\n    print(f\"等間隔{n}点の最大誤差 {err:.3f}\")\nprint(\"点を増やすほど端で暴れるのがルンゲ現象\")"
   },
   {
    "name": "3次スプライン補間で滑らかにつなぐ",
    "code": "# 自然3次スプラインの係数を三重対角方程式で解く\nxs=[0,1,2,3,4]; ys=[0,1,0.5,2,1.5]; n=len(xs)-1\nh=[xs[i+1]-xs[i] for i in range(n)]\n# 2次微分Mを求める（自然境界 M0=Mn=0）\nA=[[0.0]*(n-1) for _ in range(n-1)]; b=[0.0]*(n-1)\nfor i in range(1,n):\n    A[i-1][i-1]=2*(h[i-1]+h[i])\n    if i-2>=0: A[i-1][i-2]=h[i-1]\n    if i<n-1: A[i-1][i]=h[i]\n    b[i-1]=6*((ys[i+1]-ys[i])/h[i]-(ys[i]-ys[i-1])/h[i-1])\nfor i in range(n-1):\n    piv=A[i][i]\n    for j in range(i,n-1): A[i][j]/=piv\n    b[i]/=piv\n    for k in range(n-1):\n        if k!=i and A[k][i]:\n            factor=A[k][i]\n            for j in range(i,n-1): A[k][j]-=factor*A[i][j]\n            b[k]-=factor*b[i]\nM=[0]+b+[0]\nprint(\"節点での2次微分:\",[round(v,3) for v in M])\ndef spline(x):\n    i=min(n-1,max(0,int(x)))\n    a=(xs[i+1]-x)/h[i]; bb=(x-xs[i])/h[i]\n    return a*ys[i]+bb*ys[i+1]+((a**3-a)*M[i]+(bb**3-bb)*M[i+1])*h[i]**2/6\nfor i in range(17):\n    x=i/4; print(f\"x={x:.2f} y={spline(x):.3f} \"+\"#\"*int(spline(x)*20))"
   },
   {
    "name": "勾配降下法で最小値を探す",
    "code": "# f(x,y)=(x-3)^2+2(y+1)^2 の最小値(3,-1)を坂を下って探す\nx,y=0.0,0.0; lr=0.1\nfor step in range(31):\n    if step%5==0: print(f\"{step}歩目 ({x:.3f},{y:.3f}) f={(x-3)**2+2*(y+1)**2:.4f}\")\n    gx,gy=2*(x-3),4*(y+1)\n    x-=lr*gx; y-=lr*gy\nprint(\"学習率が大きすぎると発散する点が機械学習でも同じ\")\nprint(f\"最終位置 ({x:.4f},{y:.4f})、真の最小値 (3,-1)\")"
   },
   {
    "name": "調和級数はゆっくり発散する",
    "code": "total=0; marks={10,100,1000,10000,100000}\nfor n in range(1,100001):\n    total+=1/n\n    if n in marks: print(f\"1/{n}まで足すと {total:.4f}\")\nprint(\"項は0に近づくのに和は無限に増える\")\nprint(\"2のべきで区切ると各塊が1/2以上になるのが証明の鍵\")\nprint(\"100万項足しても約14.4にしかならない遅さ\")\nprint(\"それでも上限なく増え続けることが証明されている\")"
   },
   {
    "name": "交代級数の加速（オイラー変換）",
    "code": "import math\npartial=0\nfor n in range(1,101): partial+=(-1)**(n+1)/n\nprint(f\"ライプニッツ級数100項: {partial:.6f}（真値ln2={math.log(2):.6f}）\")\n# オイラー変換で加速\nterms=[1/(n+1) for n in range(20)]\ntotal=0\nfor k in range(20):\n    total+=terms[0]/2**(k+1)\n    terms=[terms[i]-terms[i+1] for i in range(len(terms)-1)]\n    print(f\"変換{k+1}項まで {total:.10f} 誤差{abs(total-math.log(2)):.2e}\")"
   },
   {
    "name": "バーゼル問題 ζ(2)=π²/6 への接近",
    "code": "import math\ntotal=0\nfor n in range(1,10001):\n    total+=1/n/n\n    if n in (10,100,1000,10000):\n        print(f\"{n}項まで {total:.8f} 誤差{abs(total-math.pi**2/6):.2e}\")\nprint(f\"π²/6 = {math.pi**2/6:.8f}\")\n# 残りの近似 1/n を足す外挿\nprint(f\"外挿補正後 {total+1/10000:.8f}\")"
   },
   {
    "name": "連分数で√2の最良近似分数",
    "code": "p0,p1=1,3; q0,q1=1,2\nprint(f\"1/1 = 1.000000\")\nprint(f\"3/2 = 1.500000\")\nfor _ in range(8):\n    p0,p1=p1,2*p1+p0; q0,q1=q1,2*q1+q0\n    print(f\"{p1}/{q1} = {p1/q1:.8f}  p²-2q²={p1*p1-2*q1*q1}\")\nprint(\"誤差は交互に符号を変え、分母の2乗の速さで小さくなる\")\nprint(\"99/70は分母70以下で最良の近似になっている\")"
   },
   {
    "name": "リサージュ曲線を文字で描く",
    "code": "import math\nW,H=61,25\ngrid=[[\" \"]*W for _ in range(H)]\nfor i in range(2000):\n    t=i/2000*2*math.pi\n    x=math.sin(3*t+math.pi/2); y=math.sin(2*t)\n    col=int((x+1)/2*(W-1)); row=int((1-y)/2*(H-1))\n    grid[row][col]=\"*\"\nfor row in grid: print(\"\".join(row))\nprint(\"x=sin(3t+π/2), y=sin(2t)。周波数比3:2の図形\")"
   },
   {
    "name": "陰関数でハート曲線を描く",
    "code": "W,H=61,29\nfor row in range(H):\n    y=1.6-row/(H-1)*3.0\n    line=\"\"\n    for col in range(W):\n        x=-1.6+col/(W-1)*3.2\n        v=(x*x+y*y-1)**3-x*x*y**3\n        line+=\"#\" if v<=0 else \" \"\n    print(line)\nprint(\"(x²+y²-1)³ = x²y³ という1本の式がこの形になる\")"
   },
   {
    "name": "極座標のバラ曲線 r=sin(kθ)",
    "code": "import math\nfor k in [3,4,5]:\n    W,H=41,19\n    grid=[[\" \"]*W for _ in range(H)]\n    for i in range(3000):\n        th=i/3000*2*math.pi; r=math.sin(k*th)\n        x=r*math.cos(th); y=r*math.sin(th)\n        col=int((x+1)/2*(W-1)); row=int((1-y)/2*(H-1))\n        grid[row][col]=\"*\"\n    print(f\"--- k={k} 花びら{ k if k%2 else 2*k}枚 ---\")\n    for row in grid: print(\"\".join(row))"
   },
   {
    "name": "2変数関数の等高線（鞍点）",
    "code": "chars=\" .:-=+*#%@\"\nfor row in range(21):\n    y=2-row/5; line=\"\"\n    for col in range(61):\n        x=-3+col/10\n        v=x*x-y*y  # 鞍点を持つ関数\n        idx=min(9,max(0,int((v+4)/1.4)))\n        line+=chars[idx]\n    print(line)\nprint(\"f(x,y)=x²-y²。中心は山でも谷でもない鞍点\")"
   },
   {
    "name": "エノン写像のストレンジアトラクター",
    "code": "x,y=0.1,0.1; W,H=70,26\ngrid=[[\" \"]*W for _ in range(H)]\nfor i in range(20000):\n    x,y=1-1.4*x*x+y,0.3*x\n    if i>100:\n        col=int((x+1.5)/3*(W-1)); row=int((0.5-y)/1.0*(H-1))\n        if 0<=col<W and 0<=row<H: grid[row][col]=\"*\"\nfor row in grid: print(\"\".join(row))\nprint(\"2本の単純な式の反復が、決して交わらない縞模様を作る\")"
   },
   {
    "name": "ロトカ・ヴォルテラ方程式をRK4で解く",
    "code": "# 被食者xと捕食者yの増減。オイラー法とRK4の精度差も見る\ndef deriv(x,y): return 1.1*x-0.8*x*y, 0.6*x*y-1.2*y\ndef simulate(method,steps=200,dt=0.05):\n    x,y=1.0,0.5; out=[]\n    for i in range(steps):\n        if method==\"euler\":\n            dx,dy=deriv(x,y); x+=dt*dx; y+=dt*dy\n        else:\n            k1=deriv(x,y); k2=deriv(x+dt/2*k1[0],y+dt/2*k1[1])\n            k3=deriv(x+dt/2*k2[0],y+dt/2*k2[1]); k4=deriv(x+dt*k3[0],y+dt*k3[1])\n            x+=dt/6*(k1[0]+2*k2[0]+2*k3[0]+k4[0]); y+=dt/6*(k1[1]+2*k2[1]+2*k3[1]+k4[1])\n        if i%20==0: out.append((round(x,2),round(y,2)))\n    return out\nprint(\"時刻ごとの(被食者,捕食者) RK4:\")\nprint(simulate(\"rk4\"))\nprint(\"オイラー法:\",simulate(\"euler\"))\nprint(\"両者が周期的に増減し合う様子が数値で見える\")"
   }
  ]
 },
 "py67": {
  "label": "言葉と文章：言葉遊び",
  "items": [
   {
    "name": "しりとりの連鎖を検証する",
    "code": "# しりとりの連鎖を検証する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nwords=[\"りんご\",\"ごりら\",\"らっぱ\",\"ぱんだ\",\"だるま\",\"まくら\"]\nok=True\nfor a,b in zip(words,words[1:]):\n    good=(a[-1]==b[0])\n    print(a,\"->\",b,\"OK\" if good else \"つながっていない\")\n    ok=ok and good\nprint(\"最後が「ん」:\",words[-1].endswith(\"ん\"))\nprint(\"しりとり成立:\",ok)\n"
   },
   {
    "name": "しりとりの最長チェーンを探索する",
    "code": "# しりとりの最長チェーンを探索する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nwords=[\"あめ\",\"めだか\",\"からす\",\"すいか\",\"かめ\",\"めろん\",\"ん？\",\"あいす\",\"すし\",\"しか\"]\nbest=[]\ndef dfs(chain,rest):\n    global best\n    if len(chain)>len(best): best=list(chain)\n    for w in list(rest):\n        if w[0]==chain[-1][-1] and not w.endswith(\"ん\"):\n            dfs(chain+[w],rest-{w})\nfor w in words:\n    if not w.endswith(\"ん\"): dfs([w],set(words)-{w})\nprint(\"最長:\",len(best),\"語\")\nprint(\" -> \".join(best))\n"
   },
   {
    "name": "小書き文字をそろえて回文か判定する",
    "code": "# 小書き文字をそろえて回文か判定する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ntable=str.maketrans(\"ぁぃぅぇぉっゃゅょゎ\",\"あいうえおつやゆよわ\")\ndef is_pal(s):\n    t=s.translate(table).replace(\"ー\",\"\").replace(\" \",\"\")\n    return t==t[::-1]\nfor s in [\"しんぶんし\",\"たけやぶやけた\",\"きゃき\",\"さくら\"]:\n    print(s,\"回文\" if is_pal(s) else \"回文ではない\")\n"
   },
   {
    "name": "前半から回文を組み立てる",
    "code": "# 前半から回文を組み立てる\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\ndef make_pal(half,center=\"\"):\n    return half+center+half[::-1]\nfor half,center in [(\"あい\",\"\"),(\"たけ\",\"や\"),(\"しん\",\"ぶ\"),(\"よる\",\"\")]:\n    p=make_pal(half,center)\n    print(half,\"+\",center,\"=>\",p,\"判定:\",p==p[::-1])\n"
   },
   {
    "name": "アナグラムかどうか文字の個数で判定する",
    "code": "# アナグラムかどうか文字の個数で判定する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\n# 変換・生成・判定の前後を見比べると仕組みが分かりやすくなります。\nfrom collections import Counter\npairs=[(\"listen\",\"silent\"),(\"triangle\",\"integral\"),(\"さくら\",\"らくさ\"),(\"ねこ\",\"いぬ\")]\nfor a,b in pairs:\n    print(a,b,\"同じ文字構成\" if Counter(a)==Counter(b) else \"違う\")\n"
   },
   {
    "name": "辞書からアナグラムの仲間を探す",
    "code": "# 辞書からアナグラムの仲間を探す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom collections import defaultdict\nwords=[\"ねこ\",\"こね\",\"いぬ\",\"ぬい\",\"さくら\",\"らくさ\",\"うみ\",\"みう\",\"やま\"]\ngroups=defaultdict(list)\nfor w in words: groups[tuple(sorted(w))].append(w)\nfor g in groups.values():\n    if len(g)>1: print(\"仲間:\",\" / \".join(g))\n"
   },
   {
    "name": "ローマ字から母音のパターンを抜き出す",
    "code": "# ローマ字から母音のパターンを抜き出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nwords=[\"sakura\",\"tokyo\",\"fuji\",\"arigato\",\"sushi\"]\nfor w in words:\n    vowels=\"\".join(c for c in w if c in \"aiueo\")\n    cons=\"\".join(c for c in w if c not in \"aiueo\")\n    print(w,\"母音:\",vowels,\"子音の骨格:\",cons)\n"
   },
   {
    "name": "縦読み（頭文字）を抽出して隠れた言葉を探す",
    "code": "# 縦読み（頭文字）を抽出して隠れた言葉を探す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nlines=[\"さくら咲く丘\",\"くも流れる空\",\"らっぱの音色\",\"はるの風\"]\nheads=\"\".join(line[0] for line in lines)\ntails=\"\".join(line[-1] for line in lines)\nprint(\"行頭:\",\" \".join(heads),\"=\",heads)\nprint(\"行末:\",\" \".join(tails),\"=\",tails)\nprint(\"隠れた言葉は「さくら」:\",heads.startswith(\"さくら\"))\n"
   },
   {
    "name": "指定した頭文字になるよう行を選んで折句を作る",
    "code": "# 指定した頭文字になるよう行を選んで折句を作る\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\npool={\"あ\":\"あさの光\",\"い\":\"いずみの水\",\"う\":\"うみのはて\",\"え\":\"えがおの花\",\"お\":\"おかの風\",\"か\":\"かぜの歌\"}\ntarget=\"あいうえお\"\nfor ch in target:\n    print(ch,\":\",pool.get(ch,\"（候補なし）\"))\nprint(\"折句の頭文字:\",\"\".join(pool[ch][0] for ch in target))\n"
   },
   {
    "name": "早口言葉の言いにくさを類似音で測る",
    "code": "# 早口言葉の言いにくさを類似音で測る\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef score(s):\n    pairs=sum(1 for a,b in zip(s,s[1:]) if a==b)\n    hard=sum(s.count(c) for c in \"きしちつ\")\n    return pairs*2+hard\nfor s in [\"あかまきがみあおまきがみ\",\"きしゃのきしゃがきしゃできしゃ\",\"すもももももももものうち\"]:\n    print(s,\"難しさスコア:\",score(s))\n"
   },
   {
    "name": "一文字ずつ変える言葉ラダーをBFSで解く",
    "code": "# 一文字ずつ変える言葉ラダーをBFSで解く\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom collections import deque\nwords={\"cat\",\"bat\",\"bet\",\"bot\",\"bog\",\"dog\",\"cot\",\"cog\",\"dot\"}\nstart,goal=\"cat\",\"dog\"\nq=deque([(start,[start])]); seen={start}\nwhile q:\n    w,path=q.popleft()\n    if w==goal: print(\" -> \".join(path)); break\n    for nxt in words-seen:\n        if sum(a!=b for a,b in zip(w,nxt))==1:\n            seen.add(nxt); q.append((nxt,path+[nxt]))\n"
   },
   {
    "name": "編集距離（レーベンシュタイン）をDPで求める",
    "code": "# 編集距離（レーベンシュタイン）をDPで求める\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef dist(a,b):\n    dp=list(range(len(b)+1))\n    for i,ca in enumerate(a,1):\n        prev,dp[0]=dp[0],i\n        for j,cb in enumerate(b,1):\n            cur=dp[j]\n            dp[j]=min(dp[j]+1,dp[j-1]+1,prev+(ca!=cb))\n            prev=cur\n    return dp[-1]\nfor a,b in [(\"kitten\",\"sitting\"),(\"さくら\",\"さくや\"),(\"python\",\"pythons\")]:\n    print(a,b,\"編集距離:\",dist(a,b))\n"
   },
   {
    "name": "共通の接頭辞と接尾辞を取り出す",
    "code": "# 共通の接頭辞と接尾辞を取り出す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef common(words,rev=False):\n    ws=[w[::-1] for w in words] if rev else words\n    s=\"\"\n    for chars in zip(*ws):\n        if len(set(chars))==1: s+=chars[0]\n        else: break\n    return s[::-1] if rev else s\nwords=[\"さくらんぼ\",\"さくらもち\",\"さくら色\"]\nprint(\"共通の頭:\",common(words))\nprint(\"共通の尾:\",common([\"たべもの\",\"のみもの\",\"かいもの\"],rev=True))\n"
   },
   {
    "name": "末尾の音で韻を踏む言葉をグループ化する",
    "code": "# 末尾の音で韻を踏む言葉をグループ化する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom collections import defaultdict\nwords=[\"さくら\",\"たから\",\"ちから\",\"うみ\",\"やみ\",\"そら\",\"ほら\",\"ゆき\",\"つき\"]\ngroups=defaultdict(list)\nfor w in words: groups[w[-2:]].append(w)\nfor rhyme,g in groups.items():\n    if len(g)>1: print(\"韻「\"+rhyme+\"」:\",\" / \".join(g))\n"
   },
   {
    "name": "拗音と促音を考えてモーラ数を数える",
    "code": "# 拗音と促音を考えてモーラ数を数える\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\ndef mora(s):\n    small=\"ゃゅょぁぃぅぇぉ\"\n    return sum(1 for c in s if c not in small)\nfor w in [\"きょう\",\"がっこう\",\"とうきょう\",\"ちょっと\",\"さくら\"]:\n    print(w,len(w),\"文字 /\",mora(w),\"モーラ\")\n"
   },
   {
    "name": "五七五の形式に合うかモーラで判定する",
    "code": "# 五七五の形式に合うかモーラで判定する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef mora(s): return sum(1 for c in s if c not in \"ゃゅょぁぃぅぇぉ\")\nlines=[\"ふるいけや\",\"かわずとびこむ\",\"みずのおと\"]\ncounts=[mora(x) for x in lines]\nprint(\"各行のモーラ:\",counts)\nprint(\"五七五:\",counts==[5,7,5])\nbad=[\"あきのそら\",\"とりがとぶ\",\"ゆうやけ\"]\nprint(\"別の例:\",[mora(x) for x in bad])\n"
   },
   {
    "name": "言葉の重なり部分で二語を合成する",
    "code": "# 言葉の重なり部分で二語を合成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef merge(a,b):\n    for k in range(min(len(a),len(b)),0,-1):\n        if a[-k:]==b[:k]: return a+b[k:],k\n    return a+b,0\nfor a,b in [(\"かばん\",\"ばんごはん\"),(\"さくら\",\"くらげ\"),(\"あめ\",\"めがね\")]:\n    merged,k=merge(a,b)\n    print(a,\"+\",b,\"=>\",merged,\"（重なり\",k,\"文字）\")\n"
   },
   {
    "name": "逆読みすると別の言葉になるペアを探す",
    "code": "# 逆読みすると別の言葉になるペアを探す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nwords=[\"いか\",\"かい\",\"うみ\",\"みう\",\"ねこ\",\"さくら\",\"らくさ\",\"やま\"]\ns=set(words); found=set()\nfor w in words:\n    r=w[::-1]\n    if r in s and w!=r and (r,w) not in found:\n        found.add((w,r)); print(w,\"<->\",r)\nprint(\"ペア数:\",len(found))\n"
   },
   {
    "name": "ひらがなとカタカナを相互変換する",
    "code": "# ひらがなとカタカナを相互変換する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\ndef to_kata(s): return \"\".join(chr(ord(c)+0x60) if \"ぁ\"<=c<=\"ん\" else c for c in s)\ndef to_hira(s): return \"\".join(chr(ord(c)-0x60) if \"ァ\"<=c<=\"ン\" else c for c in s)\nfor w in [\"さくら\",\"とうきょう\",\"カタカナ\",\"ひらがな\"]:\n    print(w,\"->\",to_kata(w),\"->\",to_hira(to_kata(w)))\nprint(\"カタカナを戻す:\",to_hira(\"サクラ\"))\n"
   },
   {
    "name": "濁点を分解して清音だけの形にする",
    "code": "# 濁点を分解して清音だけの形にする\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nimport unicodedata\nfor w in [\"がっこう\",\"ぱんだ\",\"ずっと\",\"さくら\"]:\n    decomposed=unicodedata.normalize(\"NFD\",w)\n    plain=\"\".join(c for c in decomposed if not unicodedata.combining(c))\n    print(w,\"分解:\",[hex(ord(c)) for c in decomposed],\"清音:\",plain)\n"
   },
   {
    "name": "同じ読みの言葉をグループ化する",
    "code": "# 同じ読みの言葉をグループ化する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom collections import defaultdict\ndata=[(\"橋\",\"はし\"),(\"箸\",\"はし\"),(\"端\",\"はし\"),(\"雨\",\"あめ\"),(\"飴\",\"あめ\"),(\"海\",\"うみ\")]\ngroups=defaultdict(list)\nfor kanji,reading in data: groups[reading].append(kanji)\nfor reading,g in groups.items():\n    print(reading,\":\",\"・\".join(g),\"同音\" if len(g)>1 else \"\")\n"
   },
   {
    "name": "一文字抜いてできる言葉を探す",
    "code": "# 一文字抜いてできる言葉を探す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nwords={\"さくら\",\"さく\",\"くら\",\"あめ\",\"あ\",\"め\",\"とうきょう\",\"とうきょ\"}\nfor w in sorted(words):\n    subs=[w[:i]+w[i+1:] for i in range(len(w))]\n    hits=[s for s in subs if s in words]\n    if hits: print(w,\"から一文字抜くと:\",hits)\n"
   },
   {
    "name": "文字を並べ替えた全パターンから辞書の言葉を探す",
    "code": "# 文字を並べ替えた全パターンから辞書の言葉を探す\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom itertools import permutations\nletters=\"ねこ\"\ndictionary={\"ねこ\",\"こね\",\"いぬ\",\"こい\"}\nfound=set()\nfor p in permutations(letters):\n    w=\"\".join(p)\n    if w in dictionary: found.add(w)\nprint(\"並べ替え総数:\",len(set(permutations(letters))))\nprint(\"辞書にあった言葉:\",sorted(found))\n"
   },
   {
    "name": "五十音表の位置で言葉を座標に変える",
    "code": "# 五十音表の位置で言葉を座標に変える\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\n# 変換・生成・判定の前後を見比べると仕組みが分かりやすくなります。\nrows=[\"あいうえお\",\"かきくけこ\",\"さしすせそ\",\"たちつてと\",\"なにぬねの\",\"はひふへほ\",\"まみむめも\",\"やゆよ\",\"らりるれろ\",\"わをん\"]\npos={c:(r,col) for r,row in enumerate(rows) for col,c in enumerate(row)}\nfor w in [\"さくら\",\"ねこ\",\"やま\"]:\n    print(w,[pos.get(c,\"?\") for c in w])\n"
   },
   {
    "name": "言葉の中の同じ文字の繰り返しパターンを調べる",
    "code": "# 言葉の中の同じ文字の繰り返しパターンを調べる\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\ndef pattern(s):\n    seen={}; out=[]\n    for c in s:\n        if c not in seen: seen[c]=len(seen)\n        out.append(str(seen[c]))\n    return \"-\".join(out)\nfor w in [\"あめあめ\",\"さくら\",\"ももも\",\"banana\",\"level\"]:\n    print(w,\"パターン:\",pattern(w))\nprint(\"同じ型:\",pattern(\"あめあめ\")==pattern(\"xyxy\"))\n"
   }
  ]
 },
 "py68": {
  "label": "言葉と文章：文章生成",
  "items": [
   {
    "name": "マルコフ連鎖で文章を生成する",
    "code": "# マルコフ連鎖で文章を生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\ntext=\"ねこ は さかな を たべる ねこ は ひなた で ねむる いぬ は さかな を みる\"\nwords=text.split(); trans={}\nfor a,b in zip(words,words[1:]):\n    trans.setdefault(a,[]).append(b)\nrandom.seed(3); w=\"ねこ\"; out=[w]\nfor _ in range(9):\n    if w not in trans: break\n    w=random.choice(trans[w]); out.append(w)\nprint(\" \".join(out))\nprint(\"遷移表:\",trans)\n"
   },
   {
    "name": "五七五に合う部品を選んで俳句風に生成する",
    "code": "# 五七五に合う部品を選んで俳句風に生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\ndef mora(s): return sum(1 for c in s if c not in \"ゃゅょぁぃぅぇぉ\")\nfive=[\"あきのそら\",\"はるのかぜ\",\"ゆきのあさ\",\"うみのいろ\"]\nseven=[\"とりがとんでいく\",\"かわのながれかな\",\"ほしがまたたくよ\"]\nrandom.seed(1)\nlines=[random.choice(five),random.choice(seven),random.choice(five)]\nfor line in lines: print(line,mora(line))\nprint(\"形式OK:\",[mora(x) for x in lines]==[5,7,5])\n"
   },
   {
    "name": "行末の音をそろえて韻を踏む詩を生成する",
    "code": "# 行末の音をそろえて韻を踏む詩を生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nfrom collections import defaultdict\nlines=[\"夕日が沈むそら\",\"風に揺れるはな\",\"遠く光るほら\",\"朝露光るはな\",\"星が瞬くそら\"]\ngroups=defaultdict(list)\nfor line in lines: groups[line[-2:]].append(line)\nrhyme=max(groups,key=lambda k:len(groups[k]))\nprint(\"選んだ韻:\",rhyme)\nfor line in groups[rhyme]: print(line)\n"
   },
   {
    "name": "天気と気分を連動させて一週間の日記を生成する",
    "code": "# 天気と気分を連動させて一週間の日記を生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nrandom.seed(11)\nweathers=[\"晴れ\",\"曇り\",\"雨\",\"晴れ\",\"曇り\",\"晴れ\",\"雨\"]\nmood={\"晴れ\":\"散歩が気持ちよかった\",\"曇り\":\"読書が進んだ\",\"雨\":\"家でゆっくりした\"}\nfor i,w in enumerate(weathers,1):\n    temp=random.randint(15,26)\n    print(i,\"日目\",w,str(temp)+\"℃\",mood[w])\n"
   },
   {
    "name": "人数に合わせてレシピの分量を換算して生成する",
    "code": "# 人数に合わせてレシピの分量を換算して生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nbase={\"米(合)\":2,\"水(ml)\":400,\"塩(小さじ)\":1,\"卵(個)\":2}\nbase_people=2; people=5\nprint(people,\"人分の分量:\")\nfor name,amount in base.items():\n    scaled=amount*people/base_people\n    print(name,\":\",int(scaled) if scaled==int(scaled) else scaled)\nprint(\"手順: 米を研ぎ、水と塩を入れて炊き、卵をのせる。\")\n"
   },
   {
    "name": "持ち物が増える童話風の出来事を生成する",
    "code": "# 持ち物が増える童話風の出来事を生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nhero=\"うさぎ\"; bag=[]\nevents=[(\"森\",\"どんぐり\"),(\"川\",\"きれいな石\"),(\"丘\",\"羽根\")]\nfor place,item in events:\n    bag.append(item)\n    print(hero,\"は\",place,\"で\",item,\"を見つけた。持ち物:\",bag)\nprint(\"最後に\",bag[-1],\"を友だちへ渡した。\")\n"
   },
   {
    "name": "体力が増減する冒険ログをシミュレーション生成する",
    "code": "# 体力が増減する冒険ログをシミュレーション生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nrandom.seed(9); hp=50\nevents=[(\"薬草を見つけた\",10),(\"坂道で転んだ\",-8),(\"泉で休んだ\",15),(\"強い風にあおられた\",-5)]\nfor name,delta in events:\n    hp=max(0,min(100,hp+delta))\n    print(name,\"体力\",delta,\"=>\",hp)\nprint(\"冒険の結果:\",\"無事に帰還\" if hp>0 else \"力尽きた\")\n"
   },
   {
    "name": "繰り返しと変奏で歌詞風コーラスを生成する",
    "code": "# 繰り返しと変奏で歌詞風コーラスを生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nbase=\"光の向こうへ歩いていこう\"\nfor i in range(4):\n    line=base if i<3 else base.replace(\"歩いて\",\"走って\")\n    print(line+(\"！\" if i==3 else \"、\"))\nprint(\"（繰り返しで覚えやすく、最後だけ変えて盛り上げる）\")\n"
   },
   {
    "name": "事実データから四択クイズと誤答を生成する",
    "code": "# 事実データから四択クイズと誤答を生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nimport random\nfacts={\"日本の首都\":\"東京\",\"水の化学式\":\"H2O\",\"富士山のある県の一つ\":\"静岡\"}\nchoices_pool=[\"大阪\",\"CO2\",\"北海道\",\"京都\",\"O2\",\"千葉\"]\nrandom.seed(4)\nfor q,ans in facts.items():\n    wrong=random.sample([c for c in choices_pool if c!=ans],3)\n    options=wrong+[ans]; random.shuffle(options)\n    print(q,\"?\",options,\"正解:\",ans)\n"
   },
   {
    "name": "選択肢の分岐をたどって全エンディングを列挙する",
    "code": "# 選択肢の分岐をたどって全エンディングを列挙する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nstory={\"入口\":[(\"左の道\",\"森\"),(\"右の道\",\"川\")],\n\"森\":[(\"進む\",\"宝の部屋\"),(\"戻る\",\"入口\")],\n\"川\":[(\"橋を渡る\",\"村\"),(\"泳ぐ\",\"滝\")]}\ndef walk(node,path,depth=0):\n    if node not in story or depth>4:\n        print(\" -> \".join(path),\"【結末:\",node,\"】\")\n        return\n    for choice,nxt in story[node]:\n        walk(nxt,path+[choice],depth+1)\nwalk(\"入口\",[\"入口\"])\n"
   },
   {
    "name": "人物の関係データから紹介文を生成する",
    "code": "# 人物の関係データから紹介文を生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\nrelations=[(\"あおい\",\"そら\",\"姉妹\"),(\"そら\",\"かい\",\"友だち\"),(\"かい\",\"あおい\",\"同級生\")]\npeople=sorted({p for a,b,_ in relations for p in (a,b)})\nprint(\"登場人物:\",people)\nfor a,b,rel in relations:\n    print(a,\"と\",b,\"は\",rel,\"です。\")\n"
   },
   {
    "name": "五感の描写を組み合わせて季節の文章を生成する",
    "code": "# 五感の描写を組み合わせて季節の文章を生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\n# 変換・生成・判定の前後を見比べると仕組みが分かりやすくなります。\nsenses={\"視覚\":\"桜の花びらが舞い\",\"聴覚\":\"小鳥の声が響き\",\"嗅覚\":\"甘い香りが漂い\",\"触覚\":\"暖かい風が頬を撫で\",\"味覚\":\"苺の甘酸っぱさが広がる\"}\nsentence=\"、\".join(senses.values())+\"春の一日だった。\"\nprint(sentence)\nfor k,v in senses.items(): print(k,\":\",v)\n"
   },
   {
    "name": "年表データから年代記の文章を生成する",
    "code": "# 年表データから年代記の文章を生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\nevents=[(2015,\"小さな店を開いた\"),(2018,\"二号店を出した\"),(2022,\"オンライン販売を始めた\"),(2026,\"十周年を迎えた\")]\nprev=None\nfor year,text in events:\n    gap=\"\" if prev is None else \"（前回から\"+str(year-prev)+\"年後）\"\n    print(str(year)+\"年、\"+text+\"。\"+gap)\n    prev=year\n"
   },
   {
    "name": "動作に合う擬音語を選んで場面を生成する",
    "code": "# 動作に合う擬音語を選んで場面を生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\n# 変換・生成・判定の前後を見比べると仕組みが分かりやすくなります。\nactions=[(\"雨が降る\",\"ざあざあ\"),(\"星が光る\",\"きらきら\"),(\"心臓が鳴る\",\"どきどき\"),(\"風が吹く\",\"そよそよ\")]\nfor action,sound in actions:\n    print(sound+\"と、\"+action+\"。\")\nprint(\"擬音語だけ:\",[s for _,s in actions])\n"
   },
   {
    "name": "箇条書きを接続詞でつないで段落に生成する",
    "code": "# 箇条書きを接続詞でつないで段落に生成する\n# デモデータを内蔵しているので、入力なしでそのまま実行できます。\n# ポイント: 値を書き換えると、結果がどう変わるか試せます。\npoints=[\"朝早く起きた\",\"山へ登った\",\"頂上で昼ごはんを食べた\",\"夕方に帰宅した\"]\nconnectors=[\"まず、\",\"次に、\",\"そして、\",\"最後に、\"]\nparagraph=\"\".join(c+p+\"。\" for c,p in zip(connectors,points))\nprint(paragraph)\nprint(\"文の数:\",paragraph.count(\"。\"))\n"
   }
  ]
 },
 "py69": {
  "label": "アートと音：テキストアート",
  "items": [
   {
    "name": "sin関数のグラフを座標に打つ",
    "code": "# xごとにy=sin(x)を計算し、対応する行に点を打つ\nimport math\nW, H = 61, 15\ngrid = [[\" \"] * W for _ in range(H)]\nfor col in range(W):\n    x = col / W * 4 * math.pi\n    y = math.sin(x)\n    row = round((1 - y) / 2 * (H - 1))\n    grid[row][col] = \"*\"\nfor row in grid:\n    print(\"\".join(row))\nprint(\"y = sin(x)  x: 0 から 4π\")"
   },
   {
    "name": "距離の式で塗りつぶした円を描く",
    "code": "# 中心からの距離が半径以下なら塗る（文字の縦長を補正）\nR = 9\nfor y in range(-R, R + 1):\n    line = \"\"\n    for x in range(-2 * R, 2 * R + 1):\n        d = (x / 2) ** 2 + y ** 2\n        line += \"#\" if d <= R * R else \" \"\n    print(line)"
   },
   {
    "name": "陰関数の不等式でハート形を描く",
    "code": "# (x²+y²-1)³ - x²y³ <= 0 の内側がハートになる\nfor row in range(15):\n    y = 1.3 - row * 0.16\n    line = \"\"\n    for col in range(41):\n        x = -1.4 + col * 0.07\n        v = (x * x + y * y - 1) ** 3 - x * x * y ** 3\n        line += \"#\" if v <= 0 else \" \"\n    print(line)"
   },
   {
    "name": "点が多角形の内側か判定して五芒星を塗る",
    "code": "# 星の頂点を結んだ多角形にレイキャスティングで内側判定\nimport math\npts = []\nfor i in range(5):\n    a = -math.pi / 2 + i * 4 * math.pi / 5\n    pts.append((20 + 18 * math.cos(a), 10 + 9 * math.sin(a)))\ndef inside(px, py):\n    c = False\n    for i in range(5):\n        x1, y1 = pts[i]; x2, y2 = pts[(i + 1) % 5]\n        if (y1 > py) != (y2 > py):\n            if px < (x2 - x1) * (py - y1) / (y2 - y1) + x1:\n                c = not c\n    return c\nfor y in range(21):\n    print(\"\".join(\"#\" if inside(x, y) else \" \" for x in range(41)))"
   },
   {
    "name": "【実用】ブレゼンハム法で線分をつないで家を描く",
    "code": "# 整数演算だけで直線上のマスを選ぶブレゼンハム法\nW, H = 41, 17\ng = [[\" \"] * W for _ in range(H)]\ndef line(x0, y0, x1, y1, ch=\"#\"):\n    dx, dy = abs(x1 - x0), -abs(y1 - y0)\n    sx = 1 if x0 < x1 else -1\n    sy = 1 if y0 < y1 else -1\n    err = dx + dy\n    while True:\n        g[y0][x0] = ch\n        if x0 == x1 and y0 == y1: break\n        e2 = 2 * err\n        if e2 >= dy: err += dy; x0 += sx\n        if e2 <= dx: err += dx; y0 += sy\nline(4, 8, 20, 1); line(20, 1, 36, 8)\nline(8, 8, 8, 15); line(32, 8, 32, 15)\nline(8, 15, 32, 15); line(17, 15, 17, 10)\nline(23, 15, 23, 10); line(17, 10, 23, 10)\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "【実用】塗りつぶし探索で閉じた部屋を色分けする",
    "code": "# 壁で囲まれた領域をスタック探索（フラッドフィル）で塗る\nmaze = [list(r) for r in [\n\"####################\",\n\"#....#.......#.....#\",\n\"#....#.......#.....#\",\n\"#....####.####.....#\",\n\"#..................#\",\n\"####################\"]]\ndef fill(sx, sy, ch):\n    stack = [(sx, sy)]\n    while stack:\n        x, y = stack.pop()\n        if maze[y][x] != \".\": continue\n        maze[y][x] = ch\n        stack += [(x+1,y),(x-1,y),(x,y+1),(x,y-1)]\nfill(1, 1, \"A\"); fill(7, 1, \"B\"); fill(15, 1, \"C\")\nfor row in maze: print(\"\".join(row))"
   },
   {
    "name": "【実用】明るさを文字の濃淡に変換して地形を表す",
    "code": "# 高さ（明るさ）0〜1 を濃淡文字の段階へ写像する変換\nimport math\nramp = \" .:-=+*#%@\"\nfor row in range(14):\n    line = \"\"\n    for col in range(56):\n        x, y = col / 9, row / 4\n        h = (math.sin(x) + math.cos(y) + math.sin((x+y)/2)) / 3\n        idx = int((h + 1) / 2 * (len(ramp) - 1))\n        line += ramp[idx]\n    print(line)\nprint(\"濃い文字ほど高い場所\")"
   },
   {
    "name": "3D立方体の頂点を回転して投影する",
    "code": "# 頂点を回転行列で回し、透視投影して辺を点で結ぶ\nimport math\nverts = [(x, y, z) for x in (-1,1) for y in (-1,1) for z in (-1,1)]\nedges = [(i,j) for i in range(8) for j in range(i+1,8)\n         if sum(a!=b for a,b in zip(verts[i],verts[j])) == 1]\nax, ay = 0.5, 0.7\ndef proj(p):\n    x, y, z = p\n    y, z = y*math.cos(ax)-z*math.sin(ax), y*math.sin(ax)+z*math.cos(ax)\n    x, z = x*math.cos(ay)+z*math.sin(ay), -x*math.sin(ay)+z*math.cos(ay)\n    s = 14 / (z + 4)\n    return round(24 + x*s*2), round(9 - y*s)\ng = [[\" \"]*49 for _ in range(19)]\nfor i, j in edges:\n    x0,y0 = proj(verts[i]); x1,y1 = proj(verts[j])\n    for t in range(21):\n        g[round(y0+(y1-y0)*t/20)][round(x0+(x1-x0)*t/20)] = \"*\"\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "法線と光の向きから球の陰影を計算する",
    "code": "# 球面の法線ベクトルと光方向の内積（ランバート反射）\nimport math\nlight = (-0.5, 0.6, 0.62)\nramp = \" .:-=+*#%@\"\nR = 10\nfor row in range(2*R+1):\n    line = \"\"\n    for col in range(4*R+1):\n        x, y = (col-2*R)/2/R, (R-row)/R\n        if x*x + y*y > 1:\n            line += \" \"; continue\n        z = math.sqrt(max(0.0, 1 - x*x - y*y))\n        d = max(0.0, x*light[0] + y*light[1] + z*light[2])\n        line += ramp[min(9, int(d * 10))]\n    print(line)"
   },
   {
    "name": "Zバッファでドーナツ（トーラス）を描く",
    "code": "# トーラス表面をサンプリングし、手前の点だけ残す\nimport math\nW, H = 57, 25\nbuf = [[-9]*W for _ in range(H)]\ng = [[\" \"]*W for _ in range(H)]\nramp = \".,-~:;=!*#$@\"\nfor ti in range(90):\n    th = ti / 90 * 2 * math.pi\n    for pi in range(180):\n        ph = pi / 180 * 2 * math.pi\n        cx, cy = 2 + math.cos(th), math.sin(th)\n        x = cx * math.cos(ph); y = cx * math.sin(ph) * 0.45 + cy * 0.6\n        z = cx * math.sin(ph) * 0.8 - cy * 0.3\n        sx, sy = round(28 + x*11), round(12 - y*11)\n        if 0 <= sx < W and 0 <= sy < H and z > buf[sy][sx]:\n            buf[sy][sx] = z\n            g[sy][sx] = ramp[min(11, max(0, int((z+2.5)*2.4)))]\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "【実用】等高線を引いて山の高さを表す",
    "code": "# 高さが一定の帯に入る場所だけ線を引く（等高線）\nimport math\nfor row in range(17):\n    line = \"\"\n    for col in range(57):\n        x, y = (col-28)/14, (row-8)/5\n        h = math.exp(-(x*x+y*y)) + 0.6*math.exp(-((x-1.2)**2+(y+0.6)**2))\n        band = int(h * 6)\n        line += str(band % 10) if abs(h*6 - band) < 0.12 else \" \"\n    print(line)\nprint(\"数字が大きいほど高い等高線\")"
   },
   {
    "name": "【実用】3次ベジェ曲線を制御点から描く",
    "code": "# 制御点4つを重み付きで混ぜる3次ベジェ曲線\nP = [(2,14),(14,0),(34,16),(50,3)]\ng = [[\" \"]*53 for _ in range(17)]\nfor i in range(101):\n    t = i / 100; u = 1 - t\n    x = u**3*P[0][0] + 3*u*u*t*P[1][0] + 3*u*t*t*P[2][0] + t**3*P[3][0]\n    y = u**3*P[0][1] + 3*u*u*t*P[1][1] + 3*u*t*t*P[2][1] + t**3*P[3][1]\n    g[round(y)][round(x)] = \"*\"\nfor x, y in P: g[y][x] = \"o\"\nfor row in g: print(\"\".join(row))\nprint(\"o=制御点  *=曲線\")"
   },
   {
    "name": "Catmull-Romスプラインで点を通る滑らかな線",
    "code": "# 与えた点を必ず通る補間曲線（ベジェとの違い）\nP = [(2,12),(12,3),(24,13),(36,4),(50,11)]\ng = [[\" \"]*53 for _ in range(16)]\npts = [P[0]] + P + [P[-1]]\nfor i in range(len(P)-1):\n    p0,p1,p2,p3 = pts[i],pts[i+1],pts[i+2],pts[i+3]\n    for j in range(31):\n        t = j/30\n        xy = []\n        for k in (0,1):\n            v = 0.5*((2*p1[k]) + (-p0[k]+p2[k])*t +\n                (2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t*t +\n                (-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t**3)\n            xy.append(v)\n        g[max(0,min(15,round(xy[1])))][round(xy[0])] = \"*\"\nfor x,y in P: g[y][x] = \"o\"\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "【実用】黄金比でレイアウトと文字階層を分割計算",
    "code": "# 黄金比1.618で画面分割と見出しサイズを決める\nphi = (1 + 5 ** 0.5) / 2\nwidth = 1200\nmain = round(width / phi)\nprint(f\"画面幅{width}px → 本文{main}px / サイド{width-main}px\")\nprint(f\"比率 {main/width:.1%} : {(width-main)/width:.1%}\")\nsize = 16\nprint(\"文字階層（本文16pxから黄金比で拡大）:\")\nfor label in (\"本文\",\"小見出し\",\"見出し\",\"大見出し\"):\n    print(f\"  {label}: {size:.1f}px\")\n    size *= phi\nprint(\"余白の目安:\", [round(8*phi**i) for i in range(5)], \"px\")"
   },
   {
    "name": "リサージュ図形の周波数比を描く",
    "code": "# x=sin(at), y=sin(bt+δ)。比3:2で結び目模様になる\nimport math\ng = [[\" \"]*53 for _ in range(21)]\nfor i in range(600):\n    t = i / 600 * 2 * math.pi\n    x = 26 + 24 * math.sin(3*t)\n    y = 10 + 9 * math.sin(2*t + math.pi/2)\n    g[round(y)][round(x)] = \"*\"\nfor row in g: print(\"\".join(row))\nprint(\"x=sin(3t), y=sin(2t+π/2)\")"
   },
   {
    "name": "アルキメデス螺旋を極座標で描く",
    "code": "# r = aθ：角度に比例して半径が伸びる螺旋\nimport math\ng = [[\" \"]*53 for _ in range(23)]\nfor i in range(500):\n    th = i / 500 * 6 * math.pi\n    r = 1.15 * th\n    x = round(26 + r * math.cos(th) * 1.9)\n    y = round(11 + r * math.sin(th) * 0.95)\n    if 0 <= x < 53 and 0 <= y < 23: g[y][x] = \"*\"\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "【実用】フォントサイズのpx・pt・em・rem換算",
    "code": "# Webと印刷で使う文字サイズ単位の変換電卓\nbase_px = 16\nprint(\"px    pt     em    rem    %\")\nfor px in (10,12,14,16,18,24,32,48):\n    pt = px * 72 / 96\n    print(f\"{px:3d}  {pt:5.1f}  {px/base_px:5.2f}  \"\n          f\"{px/base_px:5.2f}  {px/base_px*100:5.0f}%\")\nprint(f\"基準 {base_px}px = 1rem。ptは印刷用で 1pt=1/72インチ\")\nprint(f\"見出し32pxは本文の{32/base_px:.0f}倍 = 2rem\")"
   },
   {
    "name": "遠近法で奥へ続くトンネルを描く",
    "code": "# 奥行きzが増えるほど四角を 1/z で小さくする\ng = [[\" \"]*49 for _ in range(21)]\nfor k in range(9):\n    s = 1 / (1 + k * 0.55)\n    hw, hh = round(23*s), round(9*s)\n    for x in range(24-hw, 24+hw+1):\n        g[10-hh][x] = \"#\"; g[10+hh][x] = \"#\"\n    for y in range(10-hh, 10+hh+1):\n        g[y][24-hw] = \"#\"; g[y][24+hw] = \"#\"\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "アイソメトリック投影で積み木を描く",
    "code": "# 高さの違う柱を上面・左面・右面の3面で描く\nheights = [[2,1,3],[1,3,2],[3,2,1]]\nW,H = 55,24\ng = [[\" \"]*W for _ in range(H)]\ndef put(x,y,ch):\n    if 0<=x<W and 0<=y<H: g[y][x]=ch\nfor gy in range(3):\n    for gx in range(3):\n        h = heights[gy][gx]\n        cx = 14 + (gx-gy)*8\n        cy = 16 - (gx+gy)*3 - h*3\n        for dy in range(3*h):\n            for dx in range(7):\n                put(cx+dx, cy+3+dy, \":\" if dx<3 else \"|\")\n        for dx in range(7):\n            put(cx+dx, cy+2-abs(dx-3)//2, \"#\")\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "5x7ドットフォントを拡大して文字を描く",
    "code": "# ビット列で定義したフォントを拡大表示する\nFONT = {\"P\":[\"11110\",\"10001\",\"10001\",\"11110\",\"10000\",\"10000\",\"10000\"],\n        \"Y\":[\"10001\",\"10001\",\"01010\",\"00100\",\"00100\",\"00100\",\"00100\"]}\nword = \"PY\"\nfor r in range(7):\n    line = \"\"\n    for ch in word:\n        line += \"\".join(\"██\" if b==\"1\" else \"  \" for b in FONT[ch][r]) + \"  \"\n    print(line)\nprint(\"ビット1の場所だけ塗る\")"
   },
   {
    "name": "影をずらして重ねる文字合成",
    "code": "# 同じ文字を右下へずらして先に描き、本体で上書き\nart = [\"  ###  \",\" #   # \",\"#     #\",\"#######\",\"#     #\",\"#     #\"]\nW,H = 26,10\ng = [[\" \"]*W for _ in range(H)]\nfor dy,ch in ((2,\".\"),(0,\"#\")):\n    for r,row in enumerate(art):\n        for c,p in enumerate(row):\n            if p == \"#\":\n                g[r+dy][c+2+dy*2] = ch\nfor row in g: print(\"\".join(row))\nprint(\"影= .  本体= #\")"
   },
   {
    "name": "図形の輪郭だけを抽出する",
    "code": "# 隣が背景の画素だけ残すと輪郭線になる\nshape = [\"    ####    \",\"  ########  \",\" ########## \",\n         \"############\",\" ########## \",\"  ########  \",\"    ####    \"]\nH,W = len(shape), len(shape[0])\nfor y in range(H):\n    line = \"\"\n    for x in range(W):\n        if shape[y][x] != \"#\":\n            line += \" \"; continue\n        edge = any(not(0<=x+dx<W and 0<=y+dy<H) or shape[y+dy][x+dx]!=\"#\"\n                   for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)))\n        line += \"#\" if edge else \" \"\n    print(line)"
   },
   {
    "name": "【実用】配色パレットを補色・トライアドで生成",
    "code": "# 基準色の色相から配色理論でパレットを作る\nimport colorsys\nbase_h = 210 / 360\nschemes = {\"補色\": [0,180], \"トライアド\": [0,120,240],\n           \"類似色\": [-30,0,30], \"分裂補色\": [0,150,210]}\nfor name, offsets in schemes.items():\n    cols = []\n    for off in offsets:\n        r,g,b = colorsys.hsv_to_rgb((base_h+off/360)%1, 0.65, 0.9)\n        cols.append(\"#%02X%02X%02X\" % (round(r*255),\n                     round(g*255), round(b*255)))\n    print(f\"{name:6s}: {' '.join(cols)}\")\nprint(\"基準色相210度（青）からの配色\")"
   },
   {
    "name": "【実用】文字セルの縦横比を補正して円を真円に",
    "code": "# 文字セルは縦が横の約2倍。補正しないと円が縦長になる\ncell_ratio = 2.0\ncols = 40\nrows = round(cols / cell_ratio)\nprint(f\"横 {cols} 文字の円には縦 {rows} 行が必要\")\nfor y in range(rows):\n    line = \"\"\n    for x in range(cols):\n        nx = (x - cols/2) / (cols/2)\n        ny = (y - rows/2) / (rows/2)\n        line += \"#\" if nx*nx + ny*ny <= 1 else \" \"\n    print(line)"
   },
   {
    "name": "【実用】ASCIIアートが用紙に収まる文字サイズ計算",
    "code": "# A4横・余白10mmに 100桁x40行 を等幅フォントで収める\npaper_w, paper_h = 297, 210\nmargin = 10\ncols, rows = 100, 40\nusable_w = paper_w - margin*2\nusable_h = paper_h - margin*2\npt_by_w = usable_w / (cols*0.6*0.3528)\npt_by_h = usable_h / (rows*1.2*0.3528)\npt = min(pt_by_w, pt_by_h)\nprint(f\"使える範囲: {usable_w}mm x {usable_h}mm\")\nprint(f\"横から決まる上限: {pt_by_w:.1f}pt\")\nprint(f\"縦から決まる上限: {pt_by_h:.1f}pt\")\nprint(f\"→ {pt:.1f}pt 以下なら収まる（実用は {int(pt)}pt）\")"
   }
  ]
 },
 "py70": {
  "label": "アートと音：模様・フラクタル",
  "items": [
   {
    "name": "マンデルブロ集合の発散回数で濃淡をつける",
    "code": "# z=z²+c を繰り返し、発散までの回数を濃淡にする\nramp = \" .:-=+*#%@\"\nfor row in range(21):\n    line = \"\"\n    for col in range(64):\n        c = complex(-2.2 + col*0.045, 1.05 - row*0.1)\n        z = 0j; n = 0\n        while abs(z) <= 2 and n < 40:\n            z = z*z + c; n += 1\n        line += \" \" if n == 40 else ramp[min(9, n*10//40)]\n    print(line)"
   },
   {
    "name": "ジュリア集合を固定した定数で描く",
    "code": "# 初期値z0を画素ごとに変え、cを固定するのがジュリア集合\nc = complex(-0.7, 0.27)\nramp = \" .:-=+*#%@\"\nfor row in range(21):\n    line = \"\"\n    for col in range(64):\n        z = complex(-1.6 + col*0.05, 1.0 - row*0.1)\n        n = 0\n        while abs(z) <= 2 and n < 40:\n            z = z*z + c; n += 1\n        line += \" \" if n == 40 else ramp[min(9, n*10//40)]\n    print(line)\nprint(\"c = -0.7 + 0.27i\")"
   },
   {
    "name": "ビット演算でシェルピンスキー三角形",
    "code": "# (x & y) == 0 のマスだけ塗ると三角形フラクタルになる\n# パスカルの三角形の奇数だけを塗っても同じ形になる\nN = 32\nfor y in range(N):\n    line = \"\"\n    for x in range(N):\n        line += \"# \" if (x & y) == 0 else \"  \"\n    print(line.rstrip())\nprint(\"拡大しても同じ三角形が現れる自己相似形\")"
   },
   {
    "name": "3進数の桁でシェルピンスキーカーペット",
    "code": "# 座標を3進数で見て、どこかの桁が両方1なら穴\nN = 27\nfor y in range(N):\n    line = \"\"\n    for x in range(N):\n        a, b, hole = x, y, False\n        while a or b:\n            if a % 3 == 1 and b % 3 == 1:\n                hole = True; break\n            a //= 3; b //= 3\n        line += \"  \" if hole else \"██\"\n    print(line)"
   },
   {
    "name": "コッホ曲線を線分の置き換えで作る",
    "code": "# 線分を4つに置き換える再帰で雪片の1辺を作る\nimport math\npts = [(0.0, 0.0), (1.0, 0.0)]\nfor _ in range(4):\n    new = [pts[0]]\n    for (x0,y0),(x1,y1) in zip(pts, pts[1:]):\n        dx, dy = (x1-x0)/3, (y1-y0)/3\n        a = (x0+dx, y0+dy); b = (x0+2*dx, y0+2*dy)\n        mx = a[0] + dx*math.cos(-math.pi/3) - dy*math.sin(-math.pi/3)\n        my = a[1] + dx*math.sin(-math.pi/3) + dy*math.cos(-math.pi/3)\n        new += [a, (mx,my), b, (x1,y1)]\n    pts = new\ng = [[\" \"]*65 for _ in range(13)]\nfor x,y in pts:\n    g[max(0,min(12,round(11+y*30)))][round(x*64)] = \"*\"\nfor row in g: print(\"\".join(row))\nprint(f\"線分の数: {len(pts)-1}\")"
   },
   {
    "name": "ドラゴン曲線を紙の折り目から作る",
    "code": "# 紙を折るたびに折り目列を反転・反対向きでつなぐ\nturns = [1]\nfor _ in range(10):\n    turns = turns + [1] + [-t for t in reversed(turns)]\nx, y, d = 32, 12, 0\ndirs = [(1,0),(0,-1),(-1,0),(0,1)]\ng = [[\" \"]*65 for _ in range(25)]\ng[y][x] = \"*\"\nfor t in turns:\n    x += dirs[d][0]; y += dirs[d][1]\n    if 0<=x<65 and 0<=y<25: g[y][x] = \"*\"\n    d = (d + t) % 4\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "【実用】ヒルベルト曲線の順序を座標に変換する",
    "code": "# 1次元の順番dを2次元座標へ写すヒルベルト曲線\ndef d2xy(n, d):\n    x = y = 0; s = 1; t = d\n    while s < n:\n        rx = 1 & (t // 2); ry = 1 & (t ^ rx)\n        if ry == 0:\n            if rx == 1: x, y = s-1-x, s-1-y\n            x, y = y, x\n        x += s * rx; y += s * ry\n        t //= 4; s *= 2\n    return x, y\nN = 16\ng = [[\"  \"]*N for _ in range(N)]\nfor d in range(N*N):\n    x, y = d2xy(N, d)\n    g[y][x] = f\"{d%100:02d}\"\nfor row in g: print(\" \".join(row))\nprint(\"数字の順にたどると一筆書きになる\")"
   },
   {
    "name": "再帰で枝分かれする木を描く",
    "code": "# 枝の先で角度を変えた2本の枝を再帰的に伸ばす\nimport math\ng = [[\" \"]*61 for _ in range(23)]\ndef branch(x, y, ang, length, depth):\n    if depth == 0 or length < 1: return\n    x2 = x + length * math.cos(ang) * 2\n    y2 = y + length * math.sin(ang)\n    for t in range(11):\n        px = round(x + (x2-x)*t/10); py = round(y + (y2-y)*t/10)\n        if 0<=px<61 and 0<=py<23: g[py][px] = \"*\" if depth<3 else \"#\"\n    branch(x2, y2, ang-0.45, length*0.72, depth-1)\n    branch(x2, y2, ang+0.45, length*0.72, depth-1)\nbranch(30, 22, -math.pi/2, 7, 7)\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "L-systemの書き換え規則で植物を育てる",
    "code": "# 文字列を規則で置き換え、タートル描画で植物にする\nimport math\ns = \"X\"\nfor _ in range(5):\n    s = s.replace(\"X\", \"F+[[X]-X]-F[-FX]+X\").replace(\"F\", \"FF\")\ng = [[\" \"]*61 for _ in range(23)]\nx, y, ang = 30.0, 22.0, -math.pi/2\nstack = []\nfor ch in s:\n    if ch == \"F\":\n        x += math.cos(ang)*1.6; y += math.sin(ang)*0.8\n        if 0<=round(x)<61 and 0<=round(y)<23:\n            g[round(y)][round(x)] = \"*\"\n    elif ch == \"+\": ang += 0.42\n    elif ch == \"-\": ang -= 0.42\n    elif ch == \"[\": stack.append((x,y,ang))\n    elif ch == \"]\": x,y,ang = stack.pop()\nfor row in g: print(\"\".join(row))\nprint(f\"書き換え後の文字列長: {len(s)}\")"
   },
   {
    "name": "1次元セルオートマトンRule30の世代変化",
    "code": "# 自分と両隣の3マスから次の状態を決める規則30\nrow = [0]*61; row[30] = 1\nfor gen in range(20):\n    print(\"\".join(\"#\" if c else \" \" for c in row))\n    nxt = []\n    for i in range(61):\n        pat = (row[i-1] if i>0 else 0)*4 + row[i]*2 + \\\n              (row[i+1] if i<60 else 0)\n        nxt.append((30 >> pat) & 1)\n    row = nxt"
   },
   {
    "name": "ライフゲームでグライダーが進む様子",
    "code": "# 生存2〜3、誕生3の規則。グライダーは斜めに進む\ncells = {(1,0),(2,1),(0,2),(1,2),(2,2)}\ndef step(cells):\n    cand = {(x+dx,y+dy) for x,y in cells\n            for dx in (-1,0,1) for dy in (-1,0,1)}\n    nxt = set()\n    for x,y in cand:\n        n = sum((x+dx,y+dy) in cells for dx in (-1,0,1)\n                for dy in (-1,0,1)) - ((x,y) in cells)\n        if n == 3 or (n == 2 and (x,y) in cells):\n            nxt.add((x,y))\n    return nxt\nfor gen in range(0, 13, 4):\n    print(f\"--- {gen}世代 ---\")\n    for y in range(7):\n        print(\"\".join(\"#\" if (x,y) in cells else \".\" for x in range(12)))\n    for _ in range(4):\n        cells = step(cells)"
   },
   {
    "name": "3状態のBrian's Brainセルオートマトン",
    "code": "# 発火→消えかけ→空。発火は隣にちょうど2つで誕生\nimport random\nrandom.seed(7)\nW,H = 48,12\ng = [[1 if random.random()<0.18 else 0 for _ in range(W)]\n     for _ in range(H)]\nfor gen in range(3):\n    print(f\"--- {gen*6}世代 ---\")\n    for row in g:\n        print(\"\".join(\"#\" if c==1 else (\"+\" if c==2 else \" \")\n                      for c in row))\n    for _ in range(6):\n        ng = [[0]*W for _ in range(H)]\n        for y in range(H):\n            for x in range(W):\n                if g[y][x] == 1: ng[y][x] = 2\n                elif g[y][x] == 0:\n                    n = sum(g[(y+dy)%H][(x+dx)%W]==1\n                            for dx in (-1,0,1) for dy in (-1,0,1)\n                            if dx or dy)\n                    ng[y][x] = 1 if n == 2 else 0\n        g = ng"
   },
   {
    "name": "拡散律速凝集（DLA）で樹枝状結晶を育てる",
    "code": "# ランダムウォークする粒子が結晶に触れるとくっつく\nimport random\nrandom.seed(3)\nW,H = 51,21\ng = [[\" \"]*W for _ in range(H)]\ng[H//2][W//2] = \"#\"\nstuck = {(W//2,H//2)}\nfor _ in range(220):\n    x = random.randrange(W); y = random.choice([0,H-1])\n    for step in range(400):\n        if any((x+dx,y+dy) in stuck\n               for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))):\n            stuck.add((x,y)); g[y][x] = \"#\"; break\n        x = max(0,min(W-1,x+random.choice([-1,0,1])))\n        y = max(0,min(H-1,y+random.choice([-1,0,1])))\nfor row in g: print(\"\".join(row))\nprint(f\"くっついた粒子: {len(stuck)}\")"
   },
   {
    "name": "【実用】再帰的バックトラッキングで迷路を生成する",
    "code": "# 壁を掘り進み、行き止まりで戻る迷路生成\nimport random\nrandom.seed(11)\nW,H = 15,9\ng = [[\"#\"]*(2*W+1) for _ in range(2*H+1)]\nstack = [(0,0)]; seen = {(0,0)}; g[1][1] = \" \"\nwhile stack:\n    x,y = stack[-1]\n    nb = [(x+dx,y+dy) for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))\n          if 0<=x+dx<W and 0<=y+dy<H and (x+dx,y+dy) not in seen]\n    if not nb:\n        stack.pop(); continue\n    nx,ny = random.choice(nb)\n    g[2*y+1+(ny-y)][2*x+1+(nx-x)] = \" \"\n    g[2*ny+1][2*nx+1] = \" \"\n    seen.add((nx,ny)); stack.append((nx,ny))\ng[1][0] = \"S\"; g[2*H-1][2*W] = \"G\"\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "【実用】幅優先探索で迷路の最短経路を求める",
    "code": "# 幅優先探索（BFS）は最短経路を保証する\nfrom collections import deque\nmaze = [list(r) for r in [\n\"###############\",\n\"#S....#.......#\",\n\"#.##..#..###..#\",\n\"#..#.....#....#\",\n\"#.####.#####.##\",\n\"#......#......#\",\n\"#.######.####.#\",\n\"#............G#\",\n\"###############\"]]\nstart = (1,1); goal = (13,7)\nprev = {start: None}; q = deque([start])\nwhile q:\n    x,y = q.popleft()\n    if (x,y) == goal: break\n    for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):\n        n = (x+dx,y+dy)\n        if n not in prev and maze[n[1]][n[0]] != \"#\":\n            prev[n] = (x,y); q.append(n)\ncur = goal; path = []\nwhile cur: path.append(cur); cur = prev[cur]\nfor x,y in path[1:-1]: maze[y][x] = \"*\"\nfor row in maze: print(\"\".join(row))\nprint(f\"最短経路: {len(path)-1} 歩\")"
   },
   {
    "name": "【実用】ボロノイ図で最寄りの拠点ごとに色分けする",
    "code": "# 各マスを一番近い拠点の担当区域にする\nseeds = [(8,3,\"A\"),(30,2,\"B\"),(48,6,\"C\"),(16,12,\"D\"),(42,13,\"E\")]\nfor y in range(16):\n    line = \"\"\n    for x in range(57):\n        best = min(seeds, key=lambda s:(x-s[0])**2+((y-s[1])*2)**2)\n        line += best[2] if (x,y)==(best[0],best[1]) else best[2].lower()\n    print(line)\nprint(\"大文字=拠点。避難所の担当区域決めなどに使う\")"
   },
   {
    "name": "バリューノイズを重ねて雲のような模様を作る",
    "code": "# 粗い格子の乱数を補間し、細かさを変えて重ねる（fBm）\nimport random\nrandom.seed(5)\ndef noise_layer(cells):\n    grid = [[random.random() for _ in range(cells+1)]\n            for _ in range(cells+1)]\n    def val(u,v):\n        x,y = u*cells, v*cells\n        ix,iy = int(x),int(y); fx,fy = x-ix,y-iy\n        sx = fx*fx*(3-2*fx); sy = fy*fy*(3-2*fy)\n        top = grid[iy][ix]*(1-sx)+grid[iy][ix+1]*sx\n        bot = grid[iy+1][ix]*(1-sx)+grid[iy+1][ix+1]*sx\n        return top*(1-sy)+bot*sy\n    return val\nlayers = [(noise_layer(c),a) for c,a in ((3,0.5),(6,0.3),(12,0.2))]\nramp = \" .:-=+*#%@\"\nfor row in range(16):\n    line = \"\"\n    for col in range(57):\n        v = sum(f(col/57,row/16)*a for f,a in layers)\n        line += ramp[min(9,int(v*10))]\n    print(line)"
   },
   {
    "name": "トゥルシェタイルの向きで曲線模様を作る",
    "code": "# 四分円の弧を持つタイルをランダムな向きに敷く\nimport random\nrandom.seed(9)\ntiles = [[\"╭─\",\"│ \"],[\"─╮\",\" │\"],[\"│ \",\"╰─\"],[\" │\",\"─╯\"]]\nfor ty in range(6):\n    rows = [\"\",\"\"]\n    for tx in range(14):\n        t = random.choice(tiles)\n        rows[0] += t[0]; rows[1] += t[1]\n    print(rows[0]); print(rows[1])"
   },
   {
    "name": "ウラム螺旋で素数の並びを見る",
    "code": "# 渦巻きに数を並べ、素数だけ印をつける\nN = 21\ng = [[0]*N for _ in range(N)]\nx=y=N//2; n=1; g[y][x]=n\nstep=1\nwhile n < N*N:\n    for dx,dy in ((1,0),(0,-1),(-1,0),(0,1)):\n        for _ in range(step):\n            if n>=N*N: break\n            x+=dx; y+=dy; n+=1\n            if 0<=x<N and 0<=y<N: g[y][x]=n\n        if dx==0: step+=1\ndef prime(v):\n    return v>1 and all(v%i for i in range(2,int(v**0.5)+1))\nfor row in g:\n    print(\"\".join(\"#\" if prime(v) else \".\" for v in row))\nprint(\"#=素数。斜めの線に集まる傾向が見える\")"
   },
   {
    "name": "バーンズリーのシダを反復関数系で描く",
    "code": "# 4つのアフィン変換を確率で選んで点を打ち続ける\nimport random\nrandom.seed(1)\ng = [[\" \"]*41 for _ in range(21)]\nx = y = 0.0\nfor i in range(6000):\n    r = random.random()\n    if r < 0.01:   x,y = 0, 0.16*y\n    elif r < 0.86: x,y = 0.85*x+0.04*y, -0.04*x+0.85*y+1.6\n    elif r < 0.93: x,y = 0.2*x-0.26*y, 0.23*x+0.22*y+1.6\n    else:          x,y = -0.15*x+0.28*y, 0.26*x+0.24*y+0.44\n    sx, sy = round(20+x*4), round(20-y*1.9)\n    if 0<=sx<41 and 0<=sy<21: g[sy][sx] = \"*\"\nfor row in g: print(\"\".join(row))"
   },
   {
    "name": "【実用】壁紙の柄リピートと継ぎ目の計算",
    "code": "# 柄の繰り返し寸法から必要な幅数とずらし量を出す\nimport math\nwall_w, wall_h = 360, 240      # cm\npattern_w, pattern_h = 53, 64  # 柄リピート cm\nstrips = math.ceil(wall_w / pattern_w)\nrepeats = math.ceil(wall_h / pattern_h)\nprint(f\"壁 {wall_w}x{wall_h}cm、柄リピート {pattern_w}x{pattern_h}cm\")\nprint(f\"必要な幅数: {strips}幅（{strips*pattern_w}cm分）\")\nprint(f\"1幅あたり柄の繰り返し: {repeats}回\")\nprint(f\"ハーフドロップ貼りなら1幅おきに{pattern_h//2}cmずらす\")\nprint(f\"切りしろ込みの長さ: {repeats*pattern_h+10}cm/幅\")"
   },
   {
    "name": "砂山モデルで雪崩の連鎖をシミュレーション",
    "code": "# 砂が4粒たまると上下左右へ崩れる（アーベル砂山）\nN = 21\ng = [[0]*N for _ in range(N)]\ng[N//2][N//2] = 400\nchanged = True\nwhile changed:\n    changed = False\n    for y in range(N):\n        for x in range(N):\n            if g[y][x] >= 4:\n                g[y][x] -= 4; changed = True\n                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):\n                    if 0<=x+dx<N and 0<=y+dy<N:\n                        g[y+dy][x+dx] += 1\nfor row in g:\n    print(\"\".join(\" .:*#\"[min(4,v)] for v in row))"
   },
   {
    "name": "反応拡散（Gray-Scott）で斑点模様を育てる",
    "code": "# 2物質の反応と拡散の差が斑点・縞模様を生む\nW,H = 40,18\nu = [[1.0]*W for _ in range(H)]\nv = [[0.0]*W for _ in range(H)]\nfor y in range(H//2-2,H//2+2):\n    for x in range(W//2-2,W//2+2):\n        v[y][x] = 0.5\nF,k = 0.037,0.060\nfor step in range(400):\n    nu = [[0]*W for _ in range(H)]; nv = [[0]*W for _ in range(H)]\n    for y in range(H):\n        for x in range(W):\n            lap_u = u[y][(x-1)%W]+u[y][(x+1)%W]+u[(y-1)%H][x]+u[(y+1)%H][x]-4*u[y][x]\n            lap_v = v[y][(x-1)%W]+v[y][(x+1)%W]+v[(y-1)%H][x]+v[(y+1)%H][x]-4*v[y][x]\n            r = u[y][x]*v[y][x]*v[y][x]\n            nu[y][x] = u[y][x] + 0.16*lap_u - r + F*(1-u[y][x])\n            nv[y][x] = v[y][x] + 0.08*lap_v + r - (F+k)*v[y][x]\n    u,v = nu,nv\nramp = \" .:-=+*#%@\"\nfor row in v:\n    print(\"\".join(ramp[min(9,int(c*22))] for c in row))"
   },
   {
    "name": "【実用】ボックスカウント法でフラクタル次元を測る",
    "code": "# 箱の大きさを変えて数え、log-logの傾きが次元になる\nimport math\npts = {(x,y) for y in range(64) for x in range(64) if (x & y)==0}\nsizes, counts = [], []\nfor box in (1,2,4,8,16,32):\n    cells = {(x//box,y//box) for x,y in pts}\n    sizes.append(box); counts.append(len(cells))\n    print(f\"箱{box:2d}: {len(cells):4d}個\")\nxs = [math.log(1/s) for s in sizes]\nys = [math.log(c) for c in counts]\nmx,my = sum(xs)/len(xs), sum(ys)/len(ys)\nslope = sum((a-mx)*(b-my) for a,b in zip(xs,ys)) / \\\n        sum((a-mx)**2 for a in xs)\nprint(f\"フラクタル次元 ≒ {slope:.3f}（理論値 log3/log2=1.585）\")"
   },
   {
    "name": "【実用】タイルと壁紙の必要量を計算する",
    "code": "# 部屋の寸法からタイル枚数と壁紙ロール数を出す電卓\nimport math\nroom_w, room_d, room_h = 3.6, 2.7, 2.4\ntile = 0.3\ntiles = math.ceil(room_w/tile) * math.ceil(room_d/tile)\nprint(f\"床 {room_w}x{room_d}m → タイル {tiles}枚\"\n      f\"（予備10%込み {math.ceil(tiles*1.1)}枚）\")\nwall_area = 2*(room_w+room_d)*room_h\nroll_w, roll_len = 0.53, 10\nrolls = math.ceil(wall_area/(roll_w*roll_len)*1.1)\nprint(f\"壁面積 {wall_area:.1f}㎡ → 壁紙 {rolls}ロール\"\n      f\"（柄合わせ・予備10%込み）\")"
   }
  ]
 },
 "py71": {
  "label": "アートと音：アニメーション",
  "items": [
   {
    "name": "重力で跳ねるボールの放物線コマ送り",
    "code": "# 速度に重力を足し、床で反転させて減衰させる\nx, y, vx, vy = 0.0, 8.0, 2.2, 0.0\nfor frame in range(4):\n    print(f\"--- コマ{frame+1} ---\")\n    for row in range(9):\n        line = [\" \"]*44\n        if round(y) == row: line[min(43,round(x))] = \"●\"\n        print(\"\".join(line))\n    for _ in range(4):\n        vy += 0.55; x += vx; y += vy\n        if y > 8: y, vy = 8, -vy*0.78"
   },
   {
    "name": "振り子の単振動を角度から描く",
    "code": "# 角度θ=θmax·cos(ωt)。糸の先の位置を計算する\nimport math\nfor frame in range(3):\n    th = 0.9 * math.cos(frame * math.pi/2)\n    bx = round(20 + 14*math.sin(th)); by = round(2 + 7*math.cos(th))\n    print(f\"--- コマ{frame+1} 角度{math.degrees(th):+.0f}度 ---\")\n    for row in range(11):\n        line = [\" \"]*41\n        if row == 0: line[20] = \"+\"\n        t = row / max(1,by)\n        sx = round(20 + (bx-20)*t)\n        if 0 < row < by: line[sx] = \".\"\n        if row == by: line[bx] = \"●\"\n        print(\"\".join(line))"
   },
   {
    "name": "回転するプロペラの羽根を角度で描く",
    "code": "# 羽根の角度を少しずつ増やして回転させる\nimport math\nfor frame in range(4):\n    print(f\"--- コマ{frame+1} ---\")\n    g = [[\" \"]*21 for _ in range(9)]\n    for blade in range(3):\n        a = frame*math.pi/6 + blade*2*math.pi/3\n        for r in range(1,5):\n            x = round(10 + r*2*math.cos(a)); y = round(4 + r*math.sin(a))\n            g[y][x] = \"*\"\n    g[4][10] = \"O\"\n    for row in g: print(\"\".join(row))"
   },
   {
    "name": "進行波が右へ伝わる様子のコマ送り",
    "code": "# y=sin(kx-ωt)。位相がずれると波形が移動して見える\nimport math\nfor frame in range(4):\n    print(f\"--- コマ{frame+1} ---\")\n    for row in range(7):\n        line = \"\"\n        for col in range(49):\n            y = math.sin(col/6 - frame*1.2)\n            line += \"*\" if round((1-y)/2*6) == row else \" \"\n        print(line)"
   },
   {
    "name": "波紋が同心円状に広がるコマ送り",
    "code": "# 半径が増える円周だけ描くと波紋になる\nfor frame in range(4):\n    r = 1.5 + frame*1.6\n    print(f\"--- コマ{frame+1} 半径{r:.0f} ---\")\n    for row in range(9):\n        line = \"\"\n        for col in range(41):\n            d = ((col-20)/2)**2 + (row-4)**2\n            line += \"~\" if abs(d**0.5 - r) < 0.7 else \" \"\n        print(line)"
   },
   {
    "name": "【実用】動画のビットレートと容量を計算する",
    "code": "# 解像度・fps・ビットレートから容量を見積もる\ndef show(label, mbps, minutes):\n    gb = mbps * 60 * minutes / 8 / 1000\n    print(f\"{label:18s} {mbps:5.1f}Mbps {minutes}分 → {gb:.2f}GB\")\nshow(\"フルHD配信(高画質)\", 8, 60)\nshow(\"4K配信\", 25, 60)\nshow(\"スマホ撮影1080p30\", 17, 10)\nshow(\"スマホ撮影4K60\", 100, 10)\nprint(\"32GBカードに4K60は約\",\n      f\"{32*8*1000/100/60:.0f}分記録できる\")"
   },
   {
    "name": "雨粒が落ちる粒子アニメーション",
    "code": "# 粒子ごとに落下速度を持ち、下端で上へ戻す\nimport random\nrandom.seed(2)\ndrops = [[random.randrange(44), random.randrange(9),\n          random.choice([2,3])] for _ in range(26)]\nfor frame in range(4):\n    print(f\"--- コマ{frame+1} ---\")\n    g = [[\" \"]*44 for _ in range(9)]\n    for x,y,v in drops:\n        g[y][x] = \"|\"\n    for row in g: print(\"\".join(row))\n    for d in drops:\n        d[1] = (d[1] + d[2]) % 9"
   },
   {
    "name": "雪が横に揺れながら舞い落ちる",
    "code": "# 落下にsinの横揺れを足すと雪らしくなる\nimport random, math\nrandom.seed(6)\nflakes = [[random.randrange(44), random.randrange(9),\n           random.random()*6.28] for _ in range(22)]\nfor frame in range(4):\n    print(f\"--- コマ{frame+1} ---\")\n    g = [[\" \"]*44 for _ in range(9)]\n    for x,y,ph in flakes:\n        sx = int(x + 3*math.sin(ph + frame)) % 44\n        g[(y+frame) % 9][sx] = \"*\"\n    for row in g: print(\"\".join(row))"
   },
   {
    "name": "歩く人の手足の振りを位相で作る",
    "code": "# 腕と脚を逆位相で振ると歩行らしく見える\nimport math\nfor frame in range(4):\n    s = math.sin(frame * math.pi/2)\n    print(f\"--- コマ{frame+1} ---\")\n    x = 4 + frame*8\n    g = [[\" \"]*44 for _ in range(7)]\n    g[0][x] = \"O\"; g[1][x] = \"|\"; g[2][x] = \"|\"\n    g[1][x+round(2*s)] = \"\\\\\" if s>=0 else \"/\"\n    g[1][x-round(2*s)] = \"/\" if s>=0 else \"\\\\\"\n    g[3][x+round(2*s)] = \"\\\\\" if s>=0 else \"/\"\n    g[3][x-round(2*s)] = \"/\" if s>=0 else \"\\\\\"\n    g[4][x+round(3*s)] = \"_\"; g[4][x-round(3*s)] = \"_\"\n    for row in g: print(\"\".join(row))"
   },
   {
    "name": "鳥の羽ばたきを翼の角度で描く",
    "code": "# 翼の角度をsinで上下させ、左右対称に描く\nimport math\nfor frame in range(4):\n    lift = round(3*math.sin(frame*math.pi/2))\n    print(f\"--- コマ{frame+1} ---\")\n    g = [[\" \"]*41 for _ in range(9)]\n    cx, cy = 8+frame*7, 4\n    for i in range(1,9):\n        y = cy - round(lift*i/8)\n        g[y][cx-i] = \"\\\\\"; g[y][cx+i] = \"/\"\n    g[cy][cx] = \"O\"; g[cy][cx+1] = \">\"\n    for row in g: print(\"\".join(row))"
   },
   {
    "name": "魚の体をうねらせて泳がせる",
    "code": "# 体の各点に位相のずれたsinを与えるとうねる\nimport math\nfor frame in range(4):\n    print(f\"--- コマ{frame+1} ---\")\n    g = [[\" \"]*46 for _ in range(9)]\n    head = 14 + frame*8\n    for i in range(14):\n        x = head - i\n        y = round(4 + 2.2*math.sin(frame*1.6 - i*0.55))\n        g[y][x] = \">\" if i==0 else (\"<\" if i==13 else \"=\")\n    for row in g: print(\"\".join(row))"
   },
   {
    "name": "噛み合う歯車の回転位相を合わせる",
    "code": "# 歯数が違う歯車は逆向きに歯数比の速さで回る\nimport math\nfor frame in range(3):\n    print(f\"--- コマ{frame+1} ---\")\n    g = [[\" \"]*45 for _ in range(11)]\n    gears = [(13,5,8,1),(31,5,6,-8/6)]\n    for cx,cy,teeth,speed in gears:\n        r = teeth*0.85\n        for k in range(teeth):\n            a = frame*0.5*speed + k*2*math.pi/teeth\n            x = round(cx + r*1.9*math.cos(a))\n            y = round(cy + r*math.sin(a))\n            if 0<=x<45 and 0<=y<11: g[y][x] = \"#\"\n        g[cy][cx] = \"O\"\n    for row in g: print(\"\".join(row))"
   },
   {
    "name": "信号機の状態遷移をコマ送りで見る",
    "code": "# 青→黄→赤→青の状態機械。各状態に持続時間がある\nstates = [(\"青\",5),(\"黄\",1),(\"赤\",4)]\nt = 0\nfor name, dur in states:\n    for sec in range(dur):\n        lamps = {\"青\":\"○○●\",\"黄\":\"○●○\",\"赤\":\"●○○\"}[name]\n        print(f\"{t:2d}秒 [{lamps}] {name}（残り{dur-sec}秒）\")\n        t += 1\nprint(f\"1サイクル {t}秒\")"
   },
   {
    "name": "エレベーターの移動とドア開閉",
    "code": "# 階の移動とドア幅の変化を別々に制御する\nfor floor, door in [(1,0),(1,4),(2,0),(4,0),(5,2),(5,4)]:\n    print(f\"--- {floor}階 ドア{'開' if door else '閉'} ---\")\n    for f in range(5,0,-1):\n        if f == floor:\n            left = \"█\"*(4-door); right = \"█\"*(4-door)\n            print(f\"{f}F |{left}{'  '*door}{right}| ← かご\")\n        else:\n            print(f\"{f}F |        |\")"
   },
   {
    "name": "花がつぼみから開く成長コマ送り",
    "code": "# 花びらの開き具合をパラメータで少しずつ増やす\nimport math\nfor frame in range(4):\n    open_r = frame / 3\n    print(f\"--- コマ{frame+1} 開き具合{open_r:.0%} ---\")\n    g = [[\" \"]*31 for _ in range(9)]\n    for k in range(6):\n        a = k*math.pi/3 - math.pi/2\n        for r in range(1,6):\n            rr = r * (0.25 + 0.75*open_r)\n            x = round(15 + rr*2*math.cos(a))\n            y = round(4 + rr*math.sin(a)*0.8 - (1-open_r)*r*0.4)\n            if 0<=x<31 and 0<=y<9: g[y][x] = \"*\"\n    g[4][15] = \"O\"\n    for y in range(5,9): g[y][15] = \"|\"\n    for row in g: print(\"\".join(row))"
   },
   {
    "name": "月の満ち欠けを明暗境界の楕円で描く",
    "code": "# 明暗境界は位相で太さの変わる楕円の弧になる\nimport math\nfor phase, label in [(0,\"新月\"),(0.25,\"上弦\"),(0.5,\"満月\"),\n                     (0.75,\"下弦\")]:\n    print(f\"--- {label} ---\")\n    for row in range(9):\n        line = \"\"\n        for col in range(25):\n            x,y = (col-12)/6, (row-4)/4\n            if x*x+y*y > 1:\n                line += \" \"; continue\n            term = math.cos(phase*2*math.pi) * math.sqrt(max(0,1-y*y))\n            lit = x > -term if phase <= 0.5 else x < term\n            line += \"#\" if lit else \".\"\n        print(line)"
   },
   {
    "name": "日の出で太陽が昇り空が明るくなる",
    "code": "# 太陽の高さで空の明るさ（文字の濃さ）を決める\nfor frame in range(4):\n    sun_y = 7 - frame*2\n    sky = \" .:-\"[frame]\n    print(f\"--- コマ{frame+1} ---\")\n    for row in range(9):\n        line = [sky]*44\n        if row == sun_y:\n            for x in range(19,25): line[x] = \"☀\" if x==21 else \"*\"\n        if row == 8: line = list(\"▲\"*22)\n        print(\"\".join(line))"
   },
   {
    "name": "噴水の水しぶきを放物線の粒子で描く",
    "code": "# 初速度の向きが違う粒子群が重力で弧を描く\nimport math\nparts = []\nfor k in range(9):\n    ang = math.radians(50 + k*10)\n    parts.append((math.cos(ang)*3.2, -math.sin(ang)*3.2))\nfor frame in range(4):\n    print(f\"--- コマ{frame+1} ---\")\n    g = [[\" \"]*45 for _ in range(9)]\n    t = frame * 1.1\n    for vx,vy in parts:\n        x = round(22 + vx*t*2.2)\n        y = round(8 + vy*t + 0.85*t*t)\n        if 0<=x<45 and 0<=y<9: g[y][x] = \"・\"\n    g[8][22] = \"▲\"\n    for row in g: print(\"\".join(row))"
   },
   {
    "name": "電光掲示板の文字スクロール",
    "code": "# 文字列を窓の幅で切り取り、開始位置をずらす\nmsg = \"  ようこそ言語職人へ！アニメーションの練習です  \"\nwidth = 24\nfor frame in range(6):\n    start = frame*4\n    window = (msg*2)[start:start+width]\n    print(f\"|{window}|\")\nprint(\"窓を固定して文字列側を動かすのがスクロール\")\nprint(\"開始位置を増やすほど左へ流れる\")"
   },
   {
    "name": "7セグメント表示でカウントダウン",
    "code": "# 数字ごとに点灯するセグメントの組み合わせが決まる\nSEG = {0:\"abcdef\",1:\"bc\",2:\"abged\",3:\"abgcd\",4:\"fbgc\",\n       5:\"afgcd\",6:\"afgedc\",7:\"abc\",8:\"abcdefg\",9:\"abfgcd\"}\ndef draw(n):\n    s = SEG[n]\n    top = \" _ \" if \"a\" in s else \"   \"\n    mid = (\"|\" if \"f\" in s else \" \") + \\\n          (\"_\" if \"g\" in s else \" \") + (\"|\" if \"b\" in s else \" \")\n    bot = (\"|\" if \"e\" in s else \" \") + \\\n          (\"_\" if \"d\" in s else \" \") + (\"|\" if \"c\" in s else \" \")\n    return [top,mid,bot]\nfor n in (3,2,1,0):\n    print(f\"--- {n} ---\")\n    for line in draw(n): print(line)"
   },
   {
    "name": "パックマン風に口を開閉してドットを食べる",
    "code": "# 口の開き具合を周期で変え、進んだ分ドットを消す\nmouths = [\"<\", \"(\", \"C\", \"(\"]\nfor frame in range(6):\n    pos = frame*4\n    row = [\" \"]*(pos) + [mouths[frame%4]] + \\\n          [\"・\"]*((36-pos)//3)\n    print(\"\".join(row))\nprint(\"口が開く→閉じるの繰り返しで食べているように見える\")"
   },
   {
    "name": "【実用】キーフレーム間の中割り座標を補間計算",
    "code": "# 始点と終点の位置・大きさ・不透明度を補間する\nstart = {\"x\":10,\"y\":80,\"scale\":0.5,\"alpha\":0.0}\nend = {\"x\":90,\"y\":20,\"scale\":1.5,\"alpha\":1.0}\nframes = 8\nprint(\"コマ   x     y    大きさ  不透明度\")\nfor i in range(frames+1):\n    t = i / frames\n    e = t*t*(3-2*t)\n    vals = {k: start[k] + (end[k]-start[k])*e for k in start}\n    print(f\"{i:3d}  {vals['x']:5.1f} {vals['y']:5.1f}  \"\n          f\"{vals['scale']:.2f}    {vals['alpha']:.2f}\")\nprint(\"緩急をつけた補間（イーズインアウト）\")"
   },
   {
    "name": "【実用】fpsとフレーム数・尺・タイムコード換算",
    "code": "# 映像の尺とフレーム数の変換電卓\ndef show(fps, seconds):\n    frames = round(fps*seconds)\n    print(f\"{fps:5.2f}fps × {seconds}秒 = {frames}フレーム\"\n          f\"（1コマ {1000/fps:.1f}ms）\")\nshow(24, 10); show(30, 10); show(60, 10); show(23.976, 60)\nh,m,s,f,fps = 0,1,23,12,30\ntotal = ((h*60+m)*60+s) + f/fps\nprint(f\"TC {h:02d}:{m:02d}:{s:02d}:{f:02d} @{fps}fps\"\n      f\" = {total:.2f}秒 = {round(total*fps)}フレーム目\")"
   },
   {
    "name": "【実用】イージング関数の値と速度を比べる",
    "code": "# アニメーションの緩急。t:0→1 に対する進み具合\ndef ease(name,t):\n    if name==\"直線\": return t\n    if name==\"加速\": return t*t\n    if name==\"減速\": return 1-(1-t)**2\n    if name==\"緩急\": return t*t*(3-2*t)\n    return t\nfor name in [\"直線\",\"加速\",\"減速\",\"緩急\"]:\n    vals = [ease(name,t/10) for t in range(11)]\n    bar = \"\".join(\"█\" if v>=i/10 else \"・\"\n                  for i,v in enumerate(vals))\n    print(f\"{name}: {bar}\")\n    print(\"      \", \" \".join(f\"{v:.2f}\" for v in vals[::2]))"
   },
   {
    "name": "【実用】スプライトシートの切り出し座標を計算",
    "code": "# 1枚絵を格子状に切り分ける座標計算\nsheet_w, sheet_h = 512, 256\ncols, rows = 8, 4\ncw, ch = sheet_w//cols, sheet_h//rows\nprint(f\"シート{sheet_w}x{sheet_h} → 1コマ{cw}x{ch}px 全{cols*rows}コマ\")\nfor idx in (0,1,7,8,15,31):\n    x = (idx % cols)*cw; y = (idx//cols)*ch\n    print(f\"コマ{idx:2d}: 左上({x:3d},{y:3d}) 右下({x+cw},{y+ch})\")\nprint(\"アニメーションではこの矩形を順に表示する\")"
   }
  ]
 },
 "py72": {
  "label": "遊べるゲーム：数当て・推理",
  "items": [
   {
    "name": "ヒット＆ブロー（3桁コード推理）",
    "code": "# 遊び方: 3桁の秘密を予想し、位置も合えばヒット・数字だけ合えばブロー\n# 自分で遊ぶには guesses の中身を変えてください\nsecret=\"427\"\nguesses=[\"123\",\"472\",\"427\"]\nfor g in guesses:\n    hit=sum(1 for a,b in zip(g,secret) if a==b)\n    blow=sum(1 for a in g if a in secret)-hit\n    print(g,\"→ ヒット\",hit,\"ブロー\",blow)\n    if hit==3:\n        print(\"正解！コードを開けた\"); break\n"
   },
   {
    "name": "AIが二分探索で数を当てる",
    "code": "# 遊び方: あなたの秘密の数を、AIが範囲を半分ずつ狭めて当てます\nsecret=73\nlo,hi=1,100\nfor turn in range(1,10):\n    mid=(lo+hi)//2\n    print(turn,\"回目 AIの予想:\",mid)\n    if mid==secret:\n        print(\"AIが当てた！\"); break\n    elif mid<secret: lo=mid+1; print(\"  もっと大きい\")\n    else: hi=mid-1; print(\"  もっと小さい\")\n"
   },
   {
    "name": "熱い・冷たい温度計ヒント数当て",
    "code": "# 遊び方: 正解との距離で「熱い/温かい/冷たい」が変わります\nsecret=58\nfor g in [10,40,70,55,58]:\n    d=abs(g-secret)\n    hint=\"正解！\" if d==0 else \"熱い！\" if d<=5 else \"温かい\" if d<=15 else \"冷たい\"\n    print(\"予想\",g,\"→\",hint)\nprint('距離が縮むほど熱くなるので、山登りのように近づけます')\nprint('予想の回数:',5,'回で正解')\n"
   },
   {
    "name": "余りヒントで数を絞る推理",
    "code": "# 遊び方: 2・3・5・7で割った余りだけから候補を絞り込みます\nsecret=47\nhints={d:secret%d for d in (2,3,5,7)}\nprint(\"ヒント（割る数:余り）\",hints)\ncands=[n for n in range(1,101) if all(n%d==r for d,r in hints.items())]\nprint(\"1〜100の候補:\",cands)\nprint(\"候補が1つなら推理成功:\",cands==[secret])\nprint('余りの組み合わせは中国の剰余定理と呼ばれる考え方です')\nprint('割る数を増やすほど候補は絞れます')\n"
   },
   {
    "name": "素数・偶奇ヒントの候補消去",
    "code": "# 遊び方: 性質ヒントが出るたび候補リストから消していきます\ndef is_prime(n):\n    return n>1 and all(n%i for i in range(2,int(n**0.5)+1))\ncands=list(range(2,51))\nsteps=[(\"奇数である\",lambda n:n%2==1),(\"素数である\",is_prime),\n       (\"10の位が3\",lambda n:n//10==3),(\"1の位が7\",lambda n:n%10==7)]\nfor label,cond in steps:\n    cands=[n for n in cands if cond(n)]\n    print(label,\"→ 残り候補\",cands)\n"
   },
   {
    "name": "桁の和と積から2桁を推理",
    "code": "# 遊び方: 桁の和と積のヒントに合う2桁の数を全探索します\ntarget_sum,target_prod=11,28\nanswers=[]\nfor n in range(10,100):\n    a,b=divmod(n,10)\n    if a+b==target_sum and a*b==target_prod:\n        answers.append(n)\nprint(\"和が\",target_sum,\"積が\",target_prod,\"の2桁:\",answers)\nprint(\"順序を区別すると2通りあるのがポイント\")\n"
   },
   {
    "name": "数列の次の数を当てる",
    "code": "# 遊び方: 3つの数列それぞれの規則を見抜いて次を予想します\nseqs=[(\"等差\",[3,7,11,15]),(\"等比\",[2,6,18,54]),(\"フィボナッチ風\",[1,1,2,3,5])]\nfor name,s in seqs:\n    if name==\"等差\": nxt=s[-1]+(s[1]-s[0])\n    elif name==\"等比\": nxt=s[-1]*(s[1]//s[0])\n    else: nxt=s[-1]+s[-2]\n    print(name,s,\"→ 次は\",nxt)\nprint('差が一定なら等差、比が一定なら等比を見抜くのがコツ')\nprint('規則が2つ考えられる数列は、項を増やすと決まります')\n"
   },
   {
    "name": "シーザー暗号を解読する",
    "code": "# 遊び方: ずらした文字数を総当たりして読める文を探します\ncipher=\"KHOOR\"\nfor shift in range(26):\n    plain=\"\".join(chr((ord(c)-65-shift)%26+65) for c in cipher)\n    if plain in (\"HELLO\",\"WORLD\",\"TOKYO\"):\n        print(\"ずらし\",shift,\"で解読:\",plain)\nprint(\"暗号文\",cipher,\"は3文字ずらしでした\")\nprint('文字をずらすだけの暗号は26通り試せば必ず解けます')\nprint('自分で遊ぶには cipher を別の単語に変えてください')\n"
   },
   {
    "name": "アナグラム並べ替え推理",
    "code": "# 遊び方: ばらばらの文字を並べ替えて単語を作ります（辞書と照合）\nfrom collections import Counter\nletters=\"listen\"\ndictionary=[\"silent\",\"enlist\",\"tinsel\",\"banana\",\"stone\"]\nfound=[w for w in dictionary if Counter(w)==Counter(letters)]\nprint(\"文字:\",letters)\nprint(\"作れる単語:\",found)\nprint('文字の種類と個数が一致すれば並べ替え可能です')\nprint('listen から silent が作れる有名な例です')\n"
   },
   {
    "name": "犯人推理・証言の消去法",
    "code": "# 遊び方: 容疑者ごとに証言と矛盾するか調べ、残った人が犯人です\nsuspects={\"A\":{\"帽子\":\"赤\",\"場所\":\"駅\"},\"B\":{\"帽子\":\"青\",\"場所\":\"駅\"},\n          \"C\":{\"帽子\":\"赤\",\"場所\":\"公園\"},\"D\":{\"帽子\":\"青\",\"場所\":\"駅\"}}\nclues=[(\"帽子\",\"赤\"),(\"場所\",\"駅\")]\nleft=list(suspects)\nfor key,val in clues:\n    left=[s for s in left if suspects[s][key]==val]\n    print(key,\"が\",val,\"→ 残り\",left)\nprint(\"犯人は\",left[0],\"に絞れた\")\n"
   },
   {
    "name": "嘘つきが1人いる論理パズル",
    "code": "# 遊び方: 3人のうち1人だけ嘘つき。「犯人はXだ」の発言から推理します\npeople=[\"A\",\"B\",\"C\"]\n# 発言: A「犯人はB」 B「犯人はC」 C「犯人はB」\nclaims={\"A\":\"B\",\"B\":\"C\",\"C\":\"B\"}\nfor culprit in people:\n    liars=[p for p in people if claims[p]!=culprit]\n    print(\"犯人が\",culprit,\"なら嘘つきは\",liars)\n    if len(liars)==1:\n        print(\" → 嘘つき1人と一致！犯人は\",culprit)\n"
   },
   {
    "name": "天秤で偽コインを見つける",
    "code": "# 遊び方: 9枚中1枚だけ軽い偽コイン。天秤2回で特定する手順を再現\ncoins=[10,10,10,10,9,10,10,10,10]  # 5枚目が偽物\ndef weigh(a,b):\n    return \"左が軽い\" if sum(a)<sum(b) else \"右が軽い\" if sum(b)<sum(a) else \"つり合う\"\ng=[coins[0:3],coins[3:6],coins[6:9]]\nprint(\"1回目 左3枚vs中3枚:\",weigh(g[0],g[1]))\ngroup=g[1]  # 中が軽かったので中グループに偽物\nprint(\"2回目 中の1枚目vs2枚目:\",weigh(group[0:1],group[1:2]))\nprint(\"偽コインは全体の5枚目（重さ9）でした\")\n"
   },
   {
    "name": "数独の空きマスを推理する",
    "code": "# 遊び方: 行・列・3x3ブロックに入っていない数字が候補です\nboard=[[5,3,0,0,7,0,0,0,0],[6,0,0,1,9,5,0,0,0],[0,9,8,0,0,0,0,6,0],\n       [8,0,0,0,6,0,0,0,3],[4,0,0,8,0,3,0,0,1],[7,0,0,0,2,0,0,0,6],\n       [0,6,0,0,0,0,2,8,0],[0,0,0,4,1,9,0,0,5],[0,0,0,0,8,0,0,7,9]]\nr,c=0,2\nused=set(board[r])|{board[i][c] for i in range(9)}\nused|={board[i][j] for i in range(3) for j in range(3)}\nprint(\"左上の空きマスに入る候補:\",sorted(set(range(1,10))-used))\n"
   },
   {
    "name": "魔法陣の欠けた数を求める",
    "code": "# 遊び方: 縦・横・斜めの合計が同じになるよう欠けを推理します\nsq=[[8,1,6],[3,5,7],[4,0,2]]\nmagic=sum(sq[0])\nsq[2][1]=magic-sum(sq[2])\nfor row in sq: print(row)\nprint(\"各列の合計:\",[sum(sq[i][j] for i in range(3)) for j in range(3)])\nprint('斜めの合計:',sq[0][0]+sq[1][1]+sq[2][2],sq[0][2]+sq[1][1]+sq[2][0])\nprint('真ん中は合計の3分の1になる性質があります')\n"
   },
   {
    "name": "覆面算 AB+BA=121 を解く",
    "code": "# 遊び方: A,Bは違う1桁の数字。総当たりで条件に合う組み合わせを探します\nsols=[]\nfor a in range(1,10):\n    for b in range(0,10):\n        if a!=b and (10*a+b)+(10*b+a)==121:\n            sols.append((a,b))\nprint(\"AB+BA=121 の解 (A,B):\",sols)\nprint(\"つまり 56+65 や 47+74 など、A+B=11 が鍵です\")\n"
   },
   {
    "name": "座標の宝探し・マンハッタン距離",
    "code": "# 遊び方: 宝までの「縦横の歩数」だけがヒント。予想を近づけます\ntreasure=(7,3)\nfor guess in [(0,0),(5,5),(7,5),(7,3)]:\n    d=abs(guess[0]-treasure[0])+abs(guess[1]-treasure[1])\n    print(\"予想\",guess,\"→\",\"宝を発見！\" if d==0 else f\"あと{d}歩\")\nprint('距離が減る方向へ進むのが探索のコツです')\nprint('斜め移動ができない盤面ではこの距離が歩数になります')\nprint('宝の座標は(7,3)。距離0が発見の合図です')\n"
   },
   {
    "name": "方角ヒントの宝探し",
    "code": "# 遊び方: 宝が東西南北どちらにあるかだけ教えてもらえます\ntreasure=(4,6)\npos=[0,0]\nfor step in range(12):\n    if pos==list(treasure):\n        print(step,\"歩で到着！\"); break\n    if pos[0]<treasure[0]: pos[0]+=1; print(\"東へ →\",pos)\n    elif pos[1]<treasure[1]: pos[1]+=1; print(\"北へ →\",pos)\n"
   },
   {
    "name": "20の質問・動物当て決定木",
    "code": "# 遊び方: はい/いいえの質問をたどって動物を当てます\ntree=(\"空を飛ぶ？\",{\"はい\":(\"夜に活動する？\",{\"はい\":\"フクロウ\",\"いいえ\":\"スズメ\"}),\n                   \"いいえ\":(\"水の中に住む？\",{\"はい\":\"サカナ\",\"いいえ\":\"イヌ\"})})\nanswers=[\"いいえ\",\"いいえ\"]  # デモ回答。変えると別の動物になります\nnode=tree\nfor a in answers:\n    print(node[0],\"→\",a)\n    node=node[1][a]\nprint(\"答えは\",node,\"でした\")\n"
   },
   {
    "name": "間違い探し・文字列の違い位置",
    "code": "# 遊び方: 2つの文を1文字ずつ比べて、違う場所を見つけます\na=\"さくらのはながさきました\"\nb=\"さくらのはながさきましだ\"\ndiffs=[(i,x,y) for i,(x,y) in enumerate(zip(a,b)) if x!=y]\nfor i,x,y in diffs:\n    print(i+1,\"文字目:\",x,\"→\",y,\"に変わっている\")\nprint(\"違いは\",len(diffs),\"か所\")\nprint('長さが違う文では、まず文字数を比べると見つけやすい')\nprint('校正作業でも1文字ずつの比較が基本です')\n"
   },
   {
    "name": "記号パターンの次を推理",
    "code": "# 遊び方: 繰り返しの単位を見つけて次の記号を当てます\npat=\"○△△□○△△□○△\"\nfor size in range(1,6):\n    unit=pat[:size]\n    if all(pat[i]==unit[i%size] for i in range(len(pat))):\n        print(\"繰り返し単位:\",unit,\"→ 次は\",unit[len(pat)%size]); break\nprint('単位が見つかれば何番目でも予測できます')\nprint('10番目の記号も同じ単位で求められます')\n"
   },
   {
    "name": "集合推理・共通する持ち物",
    "code": "# 遊び方: 3人の持ち物の共通部分と、1人だけの物を推理します\nbags={\"A\":{\"ペン\",\"ノート\",\"消しゴム\"},\"B\":{\"ペン\",\"定規\",\"ノート\"},\n      \"C\":{\"ペン\",\"ノート\",\"はさみ\"}}\ncommon=set.intersection(*bags.values())\nprint(\"全員が持っている物:\",common)\nfor name,items in bags.items():\n    others=set.union(*[v for k,v in bags.items() if k!=name])\n    print(name,\"だけが持つ物:\",items-others)\n"
   },
   {
    "name": "年齢推理・連立方程式パズル",
    "code": "# 遊び方: 「父は子の3倍、合計48歳」から2人の年齢を推理します\nfor child in range(1,60):\n    father=3*child\n    if father+child==48:\n        print(\"子は\",child,\"歳、父は\",father,\"歳\")\n        print(\"10年後は子\",child+10,\"歳、父\",father+10,\"歳\")\nprint('合計と倍率が分かれば2人の年齢は決まります')\nprint('差は年数がたっても変わらない点も推理に使えます')\n"
   },
   {
    "name": "順位推理・並び順パズル",
    "code": "# 遊び方: ヒント（AはBより前、Cは最後…）に合う並びを全探索します\nfrom itertools import permutations\npeople=\"ABCD\"\nfor order in permutations(people):\n    pos={p:i for i,p in enumerate(order)}\n    if pos[\"A\"]<pos[\"B\"] and pos[\"C\"]==3 and pos[\"D\"]!=0:\n        print(\"条件に合う並び:\",\"→\".join(order))\nprint('全24通りから条件で絞るのがコンピュータの得意技')\nprint('ヒントを増やすと答えが1つに決まります')\n"
   },
   {
    "name": "二進数ビットヒント数当て",
    "code": "# 遊び方: 秘密の数を2進数で見て、1のビット位置がヒントです\nsecret=45\nprint(\"秘密の数の2進数:\",format(secret,\"06b\"))\nbits=[i for i in range(6) if secret>>i & 1]\nprint(\"1になっている桁（右から0番目）:\",bits)\nrebuilt=sum(2**i for i in bits)\nprint(\"ビットから復元:\",rebuilt,\"一致:\",rebuilt==secret)\nprint('6ビットで0〜63までの数を表せます')\nprint('コンピュータ内部ではすべての数がこの形です')\n"
   },
   {
    "name": "割り算の商と余りで当てる",
    "code": "# 遊び方: 7で割った商と余りを聞けば元の数が復元できます\nsecret=83\nq,r=divmod(secret,7)\nprint(\"ヒント: 7で割ると商\",q,\"余り\",r)\nprint(\"復元: 7×\",q,\"+\",r,\"=\",7*q+r)\n# 余りだけでは候補が複数残ることも確認\nprint(\"余り\",r,\"だけの候補:\",[n for n in range(100) if n%7==r][:8],\"...\")\nprint('商と余りがそろえば元の数は一意に決まります')\nprint('時刻を分から時間と分に直すのも同じ計算です')\n"
   }
  ]
 },
 "py73": {
  "label": "遊べるゲーム：カード・サイコロ・くじ",
  "items": [
   {
    "name": "ブラックジャック（21に近づける）",
    "code": "# 遊び方: カードを引いて合計21以下で止める。Aは1か11で数えます\nimport random\nrandom.seed(7)\ndeck=[min(n,10) for n in range(1,14)]*4\nrandom.shuffle(deck)\nhand=[deck.pop(),deck.pop()]\nwhile sum(hand)<17:\n    hand.append(deck.pop()); print(\"ヒット:\",hand,\"合計\",sum(hand))\nprint(\"最終手札\",hand,\"合計\",sum(hand))\nprint(\"バースト！\" if sum(hand)>21 else \"21以下でセーフ\")\n"
   },
   {
    "name": "ポーカーの役判定",
    "code": "# 遊び方: 5枚の数字の重なり方から役を判定します\nfrom collections import Counter\ndef judge(hand):\n    c=sorted(Counter(hand).values(),reverse=True)\n    straight=sorted(hand)==list(range(min(hand),min(hand)+5))\n    if straight: return \"ストレート\"\n    return { (4,1):\"フォーカード\",(3,2):\"フルハウス\",(3,1,1):\"スリーカード\",\n             (2,2,1):\"ツーペア\",(2,1,1,1):\"ワンペア\"}.get(tuple(c),\"ハイカード\")\nfor hand in [[7,7,7,2,2],[3,4,5,6,7],[9,9,4,4,1],[2,5,8,11,13]]:\n    print(hand,\"→\",judge(hand))\n"
   },
   {
    "name": "ババ抜きシミュレーション",
    "code": "# 遊び方: ペアを捨て、隣から1枚引く。ジョーカーを持った人が負け\nimport random\nrandom.seed(3)\nhands={\"A\":[1,1,3,9],\"B\":[4,4,5,0],\"C\":[2,2,6,7]}  # 0=ジョーカー\nfor name in hands:\n    pairs=[n for n in set(hands[name]) if hands[name].count(n)==2]\n    hands[name]=[n for n in hands[name] if n not in pairs]\n    print(name,\"ペアを捨てて残り\",hands[name])\nloser=[n for n,h in hands.items() if 0 in h]\nprint(\"ジョーカー保持者:\",loser)\n"
   },
   {
    "name": "神経衰弱・記憶AI対決",
    "code": "# 遊び方: めくったカードを覚えるAIがペアをそろえていきます\nboard=[3,1,4,1,3,4]\nknown={}\npairs=0\nfor turn in range(6):\n    for i,v in enumerate(board):\n        if v and i not in known:\n            known[i]=v; print(\"位置\",i,\"をめくった:\",v); break\n    seen={}\n    for i,v in list(known.items()):\n        if v in seen:\n            print(\"ペア成立！\",v); pairs+=1\n            board[seen[v]]=board[i]=0\n            del known[seen[v]],known[i]; break\n        seen[v]=i\n    if pairs==3: break\nprint(\"そろえたペア数:\",pairs,\"盤面:\",board)\n"
   },
   {
    "name": "大富豪風・強いカードを出す",
    "code": "# 遊び方: 場のカードより強いカードの中で一番弱いものを出します\nhand=[3,5,8,11,13,2]  # 2が最強\nstrength=lambda n: 15 if n==2 else n\nfield=7\nplayable=[c for c in hand if strength(c)>field]\nchoice=min(playable,key=strength) if playable else None\nprint(\"手札\",hand,\"場\",field)\nprint(\"出すカード:\",choice if choice else \"パス\")\n"
   },
   {
    "name": "UNO風・色か数字を合わせる",
    "code": "# 遊び方: 場札と色か数字が合うカードだけ出せます\nfield=(\"赤\",5)\nhand=[(\"青\",5),(\"赤\",9),(\"緑\",2),(\"黄\",5),(\"青\",7)]\nplayable=[c for c in hand if c[0]==field[0] or c[1]==field[1]]\nprint(\"場札:\",field,\"手札:\",hand)\nprint(\"出せるカード:\",playable)\nprint(\"出せなければ山札から1枚引く\")\nprint('出せるカードが複数あるときは、相手の色を避ける判断も重要')\nprint('手札が残り1枚になったら宣言を忘れずに')\n"
   },
   {
    "name": "七並べ・置ける場所を探す",
    "code": "# 遊び方: 7から両隣へ広げる。場の端に続く数字だけ置けます\ntable={\"♠\":(5,9),\"♥\":(7,7),\"♦\":(6,8),\"♣\":(7,7)}\nhand=[(\"♠\",4),(\"♠\",10),(\"♥\",6),(\"♦\",5),(\"♣\",3)]\nfor suit,num in hand:\n    lo,hi=table[suit]\n    ok=num==lo-1 or num==hi+1\n    print(suit,num,\"→\",\"置ける\" if ok else \"置けない\")\nprint('置けないカードは温存し、相手の道をふさぐ戦略もあります')\nprint('パス回数の上限ルールで駆け引きが生まれます')\n"
   },
   {
    "name": "ハイ＆ロー（次は大きい？）",
    "code": "# 遊び方: 次のカードが今より大きいか小さいか当てる連勝ゲーム\nimport random\nrandom.seed(0)\ncards=[random.randint(1,13) for _ in range(6)]\nscore=0\nfor now,nxt in zip(cards,cards[1:]):\n    guess=\"ハイ\" if now<=7 else \"ロー\"\n    win=(nxt>now) if guess==\"ハイ\" else (nxt<now)\n    score+=win\n    print(now,\"→\",nxt,\"予想\",guess,\"的中\" if win else \"はずれ\")\nprint(\"的中数:\",score,\"/\",len(cards)-1)\n"
   },
   {
    "name": "サイコロ2個の合計を予想",
    "code": "# 遊び方: 2個の合計は7が一番出やすい。確率も一緒に確認します\nimport random\nfrom collections import Counter\nrandom.seed(5)\nrolls=[random.randint(1,6)+random.randint(1,6) for _ in range(600)]\ncnt=Counter(rolls)\nfor total in range(2,13):\n    print(\"合計\",total,\":\" ,\"#\"*(cnt[total]//4),cnt[total],\"回\")\nprint(\"一番多かった合計:\",cnt.most_common(1)[0])\n"
   },
   {
    "name": "ゾロ目が出るまで振る",
    "code": "# 遊び方: 2個のサイコロでゾロ目が出るまでの回数を競います\nimport random\nrandom.seed(9)\nfor count in range(1,100):\n    a,b=random.randint(1,6),random.randint(1,6)\n    print(count,\"回目:\",a,b)\n    if a==b:\n        print(\"ゾロ目！\",count,\"回で成功（期待値は6回）\"); break\n"
   },
   {
    "name": "サイコロポーカー役判定",
    "code": "# 遊び方: 5個のサイコロの出目で役と得点を決めます\nfrom collections import Counter\ndef score(dice):\n    c=sorted(Counter(dice).values(),reverse=True)\n    if c==[5]: return \"ファイブダイス 50点\"\n    if c==[4,1]: return \"フォーダイス 40点\"\n    if c==[3,2]: return \"フルハウス 25点\"\n    if sorted(dice) in ([1,2,3,4,5],[2,3,4,5,6]): return \"ストレート 30点\"\n    return f\"合計 {sum(dice)}点\"\nfor dice in [[6,6,6,6,6],[2,3,4,5,6],[3,3,3,5,5],[1,2,4,5,6]]:\n    print(dice,\"→\",score(dice))\n"
   },
   {
    "name": "すごろく・止まったマスのイベント",
    "code": "# 遊び方: サイコロで進み、イベントマスで進んだり戻ったりします\nimport random\nrandom.seed(4)\nevents={5:3,9:-4,14:2,18:-6,22:3}\npos=0\nfor turn in range(1,20):\n    pos+=random.randint(1,6)\n    print(turn,\"投目 位置\",pos,end=\"\")\n    if pos in events:\n        pos+=events[pos]; print(\" イベントで\",pos,\"へ\",end=\"\")\n    print()\n    if pos>=25:\n        print(\"ゴール！\"); break\n"
   },
   {
    "name": "ルーレット・赤黒と数字賭け",
    "code": "# 遊び方: 0〜36のルーレット。赤黒賭けと1点賭けの配当を比べます\nimport random\nrandom.seed(21)\nred={1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36}\nball=random.randint(0,36)\nprint(\"出目:\",ball,\"赤\" if ball in red else \"黒\" if ball else \"緑(0)\")\nprint(\"赤に100円賭けた場合:\",200 if ball in red else 0,\"円戻り\")\nprint(\"7に100円賭けた場合:\",3600 if ball==7 else 0,\"円戻り\")\n"
   },
   {
    "name": "宝くじ番号の照合",
    "code": "# 遊び方: 買った番号と当選番号を末尾から照合して等級を決めます\nwinning=\"482913\"\nmine=[\"482913\",\"102913\",\"999913\",\"111113\",\"555555\"]\nfor ticket in mine:\n    match=0\n    for a,b in zip(reversed(ticket),reversed(winning)):\n        if a!=b: break\n        match+=1\n    print(ticket,\"→ 末尾\",match,\"桁一致\")\n"
   },
   {
    "name": "あみだくじの経路をたどる",
    "code": "# 遊び方: 横線に出会ったら隣の縦線へ移動しながら下ります\n# 横線: (段, 左の線番号)\nbars=[(0,0),(1,2),(2,1),(3,0),(4,2)]\nnames=[\"A賞\",\"B賞\",\"C賞\",\"はずれ\"]\nfor start in range(4):\n    pos=start\n    for row,left in bars:\n        if pos==left: pos+=1\n        elif pos==left+1: pos-=1\n    print(\"スタート\",start+1,\"番 →\",names[pos])\n"
   },
   {
    "name": "重み付きくじ引き",
    "code": "# 遊び方: 当たりやすさに差があるくじを、重みの割合で引きます\nimport random\nrandom.seed(2)\nprizes=[(\"1等\",1),(\"2等\",9),(\"3等\",30),(\"はずれ\",60)]\nbag=[name for name,w in prizes for _ in range(w)]\nfrom collections import Counter\nresult=Counter(random.choice(bag) for _ in range(1000))\nfor name,w in prizes:\n    print(name,\"設定\",w,\"% 実測\",result[name]/10,\"%\")\n"
   },
   {
    "name": "ガチャの天井システム",
    "code": "# 遊び方: 確率3%でも90回で天井（確定）になる仕組みを再現します\nimport random\nrandom.seed(8)\nfor pull in range(1,200):\n    hit=random.random()<0.03\n    if hit or pull==90:\n        print(pull,\"回目で最高レア獲得！\",\"天井到達\" if pull==90 and not hit else \"確率で当選\")\n        break\n    if pull%30==0: print(pull,\"回目…まだ出ない\")\n"
   },
   {
    "name": "ビンゴカードとリーチ判定",
    "code": "# 遊び方: 縦・横・斜めのどれか1列そろえばビンゴ。あと1つはリーチ\ncard=[[3,17,28,41,60],[8,22,0,52,66],[11,19,33,47,71],\n      [5,26,38,49,63],[14,29,44,58,75]]  # 0はフリー\ncalled={3,17,28,41,8,22,52,11,33,47,71,5,63,14,29,44,58}\nlines=[]\nfor i in range(5):\n    lines.append(card[i]); lines.append([card[j][i] for j in range(5)])\nlines.append([card[i][i] for i in range(5)])\nlines.append([card[i][4-i] for i in range(5)])\nfor line in lines:\n    missing=[n for n in line if n and n not in called]\n    if len(missing)<=1:\n        print(\"列\",line,\"→\",\"ビンゴ！\" if not missing else f\"リーチ（あと{missing}）\")\n"
   },
   {
    "name": "スロット3リール判定",
    "code": "# 遊び方: 3つの絵柄がそろえば大当たり、2つでも小当たりです\nimport random\nrandom.seed(14)\nsymbols=[\"🍒\",\"🍋\",\"🔔\",\"⭐\",\"7\"]\nfor spin in range(8):\n    reels=[random.choice(symbols) for _ in range(3)]\n    same=max(reels.count(s) for s in set(reels))\n    prize=\"大当たり100枚\" if same==3 else \"小当たり10枚\" if same==2 else \"はずれ\"\n    print(\" \".join(reels),\"→\",prize)\n"
   },
   {
    "name": "コイントス連勝チャレンジ",
    "code": "# 遊び方: 表が出続ける限り連勝。裏で終了、連勝数で得点が倍増\nimport random\nrandom.seed(6)\nstreak=0\nwhile True:\n    coin=random.choice([\"表\",\"裏\"])\n    print(\"コイン:\",coin)\n    if coin==\"裏\": break\n    streak+=1\nprint(\"連勝:\",streak,\"得点:\",2**streak if streak else 0)\n"
   },
   {
    "name": "丁半（サイコロ合計の偶奇）",
    "code": "# 遊び方: 2個の合計が偶数（丁）か奇数（半）かを当てます\nimport random\nrandom.seed(13)\nmoney=1000\nfor bet,guess in [(100,\"丁\"),(200,\"半\"),(100,\"丁\"),(300,\"半\")]:\n    total=random.randint(1,6)+random.randint(1,6)\n    answer=\"丁\" if total%2==0 else \"半\"\n    money+=bet if guess==answer else -bet\n    print(\"合計\",total,answer,\"予想\",guess,\"所持金\",money)\n"
   },
   {
    "name": "山札に残るカードの確率計算",
    "code": "# 遊び方: 見えているカードから、次に赤が出る確率を計算します\nseen_red,seen_black=10,7\nleft_red,left_black=26-seen_red,26-seen_black\np=left_red/(left_red+left_black)\nprint(\"残り 赤\",left_red,\"枚 黒\",left_black,\"枚\")\nprint(\"次が赤の確率:\",round(p*100,1),\"%\")\nprint(\"赤に賭けるのが有利\" if p>0.5 else \"黒に賭けるのが有利\")\nprint('見えたカードを数えるカウンティングの基本です')\nprint('確率が50%を超えた側に賭けるのが期待値の考え方')\n"
   },
   {
    "name": "カード交換トレード交渉",
    "code": "# 遊び方: 欲しいカードと余ったカードが互いに合えば交換成立です\nmine_want={\"ピカチュウ風\",\"ドラゴン\"}\nmine_give={\"スライム\",\"ゴブリン\",\"妖精\"}\nfriend_want={\"妖精\",\"騎士\"}\nfriend_give={\"ドラゴン\",\"魔法使い\"}\ni_get=mine_want & friend_give\nfriend_get=friend_want & mine_give\nprint(\"私がもらえる:\",i_get,\"相手がもらえる:\",friend_get)\nprint(\"交換成立！\" if i_get and friend_get else \"交渉不成立\")\n"
   },
   {
    "name": "くじの期待値を比べる",
    "code": "# 遊び方: 賞金×確率の合計（期待値）で、どちらのくじが得か比べます\nlotteries={\"Aくじ\":(100,[(10000,0.005),(1000,0.05)]),\n           \"Bくじ\":(100,[(500,0.15),(0,0.85)])}\nfor name,(price,prizes) in lotteries.items():\n    ev=sum(prize*prob for prize,prob in prizes)\n    print(name,\"価格\",price,\"円 期待値\",ev,\"円 差し引き\",ev-price,\"円\")\nprint('期待値が価格より低ければ、長期的には損をします')\nprint('宝くじの期待値は価格の約半分と言われます')\n"
   },
   {
    "name": "トランプ21枚マジックの仕組み",
    "code": "# 遊び方: 3列に並べて列を聞く操作を繰り返すと中央に来る仕組み\ncards=list(range(1,22))\nchosen=13\nfor step in range(3):\n    columns=[cards[i::3] for i in range(3)]\n    col=[i for i,c in enumerate(columns) if chosen in c][0]\n    order=[c for i,c in enumerate(columns) if i!=col]\n    cards=order[0]+columns[col]+order[1]\n    print(step+1,\"回目: 選んだ列を真ん中に集めた。中央のカードは\",cards[10])\nprint(\"3回で必ず11番目に来るのが種明かし\")\n"
   }
  ]
 },
 "py74": {
  "label": "遊べるゲーム：ボード・盤面",
  "items": [
   {
    "name": "三目並べ・勝ち筋を見つけるAI",
    "code": "# 遊び方: ○があと1つで勝てる場所、×を止める場所を探します\nboard=[[\"○\",\"○\",\"\"],[\"×\",\"×\",\"\"],[\"\",\"\",\"\"]]\nlines=[[(i,j) for j in range(3)] for i in range(3)]+\\\n      [[(i,j) for i in range(3)] for j in range(3)]+\\\n      [[(i,i) for i in range(3)],[(i,2-i) for i in range(3)]]\nfor mark,label in [(\"○\",\"勝ち手\"),(\"×\",\"止める手\")]:\n    for line in lines:\n        vals=[board[i][j] for i,j in line]\n        if vals.count(mark)==2 and vals.count(\"\")==1:\n            print(label,\":\",line[vals.index(\"\")],\"に置く\")\nfor row in board: print(row)\n"
   },
   {
    "name": "五目並べ・5つ並び判定",
    "code": "# 遊び方: 盤面の全方向を調べて5つ並んでいるか判定します\nboard=[\".....\",\"●●●●●\",\".○○...\",\"..○...\",\"...○..\"]\nfound=False\nfor i in range(5):\n    for j in range(5):\n        for di,dj in [(0,1),(1,0),(1,1),(1,-1)]:\n            cells=[(i+di*k,j+dj*k) for k in range(5)]\n            if all(0<=x<5 and 0<=y<5 for x,y in cells):\n                vals=[board[x][y] for x,y in cells]\n                if len(set(vals))==1 and vals[0]!=\".\":\n                    print(vals[0],\"が5つ並んだ！開始位置\",cells[0]); found=True\nprint(\"判定完了\",found)\n"
   },
   {
    "name": "オセロ・石をひっくり返す",
    "code": "# 遊び方: 黒を置くと、挟んだ白石がすべて黒に変わります\nboard=[list(\"........\") for _ in range(8)]\nboard[3][3]=board[4][4]=\"○\"; board[3][4]=board[4][3]=\"●\"\nr,c=2,3  # 黒を置く場所\nboard[r][c]=\"●\"\nfor dr,dc in [(1,0),(-1,0),(0,1),(0,-1),(1,1),(1,-1),(-1,1),(-1,-1)]:\n    line=[]; i,j=r+dr,c+dc\n    while 0<=i<8 and 0<=j<8 and board[i][j]==\"○\":\n        line.append((i,j)); i+=dr; j+=dc\n    if line and 0<=i<8 and 0<=j<8 and board[i][j]==\"●\":\n        for x,y in line: board[x][y]=\"●\"\nfor row in board: print(\"\".join(row))\nprint(\"黒の数:\",sum(row.count(\"●\") for row in board))\n"
   },
   {
    "name": "将棋・桂馬の動き判定",
    "code": "# 遊び方: 桂馬は前に2・横に1だけ跳べます。行き先を列挙します\ndef keima_moves(r,c,own):\n    moves=[]\n    for dr,dc in [(-2,-1),(-2,1)]:  # 先手は上方向\n        nr,nc=r+dr,c+dc\n        if 0<=nr<9 and 0<=nc<9 and (nr,nc) not in own:\n            moves.append((nr,nc))\n    return moves\nprint(\"桂馬(7,4)の行き先:\",keima_moves(7,4,{(5,3)}))\nprint(\"味方がいるマスは除外され、敵がいれば取れます\")\n"
   },
   {
    "name": "チェス・ナイトの最短手数",
    "code": "# 遊び方: ナイトの跳び方で目標まで最短何手か幅優先探索します\nfrom collections import deque\nstart,goal=(0,0),(7,7)\ndist={start:0}; q=deque([start])\nwhile q:\n    r,c=q.popleft()\n    if (r,c)==goal: break\n    for dr,dc in [(2,1),(2,-1),(-2,1),(-2,-1),(1,2),(1,-2),(-1,2),(-1,-2)]:\n        nxt=(r+dr,c+dc)\n        if 0<=nxt[0]<8 and 0<=nxt[1]<8 and nxt not in dist:\n            dist[nxt]=dist[(r,c)]+1; q.append(nxt)\nprint(start,\"から\",goal,\"まで最短\",dist[goal],\"手\")\n"
   },
   {
    "name": "囲碁・呼吸点がなくなると取れる",
    "code": "# 遊び方: 石の上下左右の空き（呼吸点）が0になると取り除かれます\nboard=[list(\".....\") ,list(\".●○..\"),list(\"●○○●.\"),list(\".●○..\"),list(\".....\")]\ndef liberties(r,c):\n    return sum(1 for dr,dc in [(1,0),(-1,0),(0,1),(0,-1)]\n               if board[r+dr][c+dc]==\".\")\nfor r in range(1,4):\n    for c in range(1,4):\n        if board[r][c]==\"○\":\n            print(\"白石\",(r,c),\"の呼吸点:\",liberties(r,c))\nprint(\"つながった石は呼吸点を共有するので、全体で0になると取られます\")\n"
   },
   {
    "name": "15パズル・タイルを滑らせる",
    "code": "# 遊び方: 空きマスの隣のタイルだけ動かせます。完成までの距離も表示\nboard=[[1,2,3,4],[5,6,7,8],[9,10,0,12],[13,14,11,15]]\ndef show(b):\n    for row in b: print([\"  \" if n==0 else f\"{n:2d}\" for n in row])\nshow(board)\n# 11を空きへ滑らせる\nboard[2][2],board[3][2]=board[3][2],board[2][2]\nprint(\"11を上に滑らせた後:\"); show(board)\nwrong=sum(1 for i in range(4) for j in range(4)\n          if board[i][j] and board[i][j]!=i*4+j+1)\nprint(\"定位置にないタイル:\",wrong,\"枚\")\n"
   },
   {
    "name": "マインスイーパー・周囲の地雷数",
    "code": "# 遊び方: 各マスの数字は周囲8マスの地雷の数です\nmines={(0,2),(2,0),(2,3),(4,4)}\nfor r in range(5):\n    row=\"\"\n    for c in range(5):\n        if (r,c) in mines: row+=\" *\"\n        else:\n            n=sum((r+dr,c+dc) in mines for dr in(-1,0,1) for dc in(-1,0,1))\n            row+=f\" {n}\"\n    print(row)\n"
   },
   {
    "name": "ノノグラム・行のヒントを作る",
    "code": "# 遊び方: 塗られたマスの連続数からヒント数字を作ります（逆も推理可能）\npicture=[\".##..\",\"####.\",\"..##.\",\".####\",\"##..#\"]\nfor row in picture:\n    hints=[]; run=0\n    for ch in row+\" .\":\n        if ch==\"#\": run+=1\n        elif run: hints.append(run); run=0\n    print(row,\"ヒント:\",hints)\n"
   },
   {
    "name": "ライフゲーム・生命の世代交代",
    "code": "# 遊び方: 隣が2〜3個で生存、ちょうど3個で誕生する自動盤面\nlive={(1,2),(2,3),(3,1),(3,2),(3,3)}  # グライダー\nfor gen in range(5):\n    print(\"世代\",gen,sorted(live))\n    cand=set()\n    for r,c in live:\n        for dr in(-1,0,1):\n            for dc in(-1,0,1): cand.add((r+dr,c+dc))\n    nxt=set()\n    for r,c in cand:\n        n=sum((r+dr,c+dc) in live for dr in(-1,0,1) for dc in(-1,0,1))-((r,c) in live)\n        if n==3 or (n==2 and (r,c) in live): nxt.add((r,c))\n    live=nxt\n"
   },
   {
    "name": "迷路の最短経路を探索",
    "code": "# 遊び方: 壁を避けてスタートからゴールへの最短ルートを探します\nfrom collections import deque\nmaze=[\"S..#G\",\"##.#.\",\"...#.\",\".##..\",\".....\"]\nstart=(0,0); goal=(0,4)\nprev={start:None}; q=deque([start])\nwhile q:\n    r,c=q.popleft()\n    for dr,dc in [(1,0),(-1,0),(0,1),(0,-1)]:\n        nxt=(r+dr,c+dc)\n        if 0<=nxt[0]<5 and 0<=nxt[1]<5 and maze[nxt[0]][nxt[1]]!=\"#\" and nxt not in prev:\n            prev[nxt]=(r,c); q.append(nxt)\npath=[]; cur=goal\nwhile cur: path.append(cur); cur=prev[cur]\nprint(\"最短経路:\",path[::-1],\"歩数:\",len(path)-1)\n"
   },
   {
    "name": "四目並べ・重力で落とす",
    "code": "# 遊び方: 列を選ぶと駒が一番下の空きに落ちます。4つ並べば勝ち\nboard=[[\".\" ]*7 for _ in range(6)]\ndef drop(col,mark):\n    for r in range(5,-1,-1):\n        if board[r][col]==\".\":\n            board[r][col]=mark; return r\n    return None\nfor col,mark in [(3,\"●\"),(3,\"○\"),(2,\"●\"),(4,\"○\"),(1,\"●\"),(5,\"○\"),(0,\"●\")]:\n    print(mark,\"を列\",col,\"へ → 行\",drop(col,mark))\nfor row in board: print(\"\".join(row))\nprint(\"●が横に4つ並んで勝利\")\n"
   },
   {
    "name": "テトリス風・ライン消去と得点",
    "code": "# 遊び方: 横一列が埋まると消えて上の行が落ち、得点が入ります\nboard=[list(\"..........\"),list(\"....##....\"),list(\"#########.\"),\n       list(\"##########\"),list(\"##########\")]\nfull=[i for i,row in enumerate(board) if all(ch==\"#\" for ch in row)]\nboard=[row for i,row in enumerate(board) if i not in full]\nboard=[list(\"..........\") for _ in full]+board\nfor row in board: print(\"\".join(row))\nprint(len(full),\"ライン消去 得点:\",[0,100,300,500,800][len(full)])\n"
   },
   {
    "name": "ぷよ風・つながった同色を消す",
    "code": "# 遊び方: 同じ色が4つ以上つながると消え、連鎖の元になります\nboard=[list(\"R...\"),list(\"RR..\"),list(\"RGG.\"),list(\"GGGG\")]\nseen=set(); groups=[]\nfor r in range(4):\n    for c in range(4):\n        if board[r][c]==\".\" or (r,c) in seen: continue\n        color=board[r][c]; stack=[(r,c)]; group=[]\n        while stack:\n            x,y=stack.pop()\n            if (x,y) in seen or not(0<=x<4 and 0<=y<4) or board[x][y]!=color: continue\n            seen.add((x,y)); group.append((x,y))\n            stack+= [(x+1,y),(x-1,y),(x,y+1),(x,y-1)]\n        groups.append((color,group))\nfor color,g in groups:\n    print(color,len(g),\"個つながり\",\"→ 消える\" if len(g)>=4 else \"→ 残る\")\n"
   },
   {
    "name": "倉庫番・箱を押す",
    "code": "# 遊び方: プレイヤーが箱を押してゴールへ運びます（引くことは不可）\ngrid=[list(\"######\"),list(\"#@$..#\"),list(\"#....#\"),list(\"######\")]\n# @=人 $=箱 .=ゴール。右へ2回押す動きを再現\ndef move_right(g):\n    for r,row in enumerate(g):\n        if \"@\" in row:\n            c=row.index(\"@\")\n            if g[r][c+1]==\"$\" and g[r][c+2] in \". \":\n                g[r][c+2]=\"$\"; g[r][c+1]=\"@\"; g[r][c]=\" \"\n            elif g[r][c+1] in \". \":\n                g[r][c+1]=\"@\"; g[r][c]=\" \"\nfor step in range(2):\n    move_right(grid)\n    print(step+1,\"回押した後:\")\n    for row in grid: print(\"\".join(row))\n"
   },
   {
    "name": "陣取り・塗りつぶし範囲",
    "code": "# 遊び方: クリックしたマスと同じ色の範囲が一気に塗り替わります\nboard=[list(\"AAAB\"),list(\"AABB\"),list(\"CCBB\"),list(\"CCCB\")]\ntarget=board[0][0]; stack=[(0,0)]; painted=0\nwhile stack:\n    r,c=stack.pop()\n    if not(0<=r<4 and 0<=c<4) or board[r][c]!=target: continue\n    board[r][c]=\"X\"; painted+=1\n    stack+=[(r+1,c),(r-1,c),(r,c+1),(r,c-1)]\nfor row in board: print(\"\".join(row))\nprint(painted,\"マスを塗り替えた\")\n"
   },
   {
    "name": "島の数を数える盤面",
    "code": "# 遊び方: 上下左右でつながった陸地を1つの島として数えます\ngrid=[\"11000\",\"11000\",\"00100\",\"00011\"]\nseen=set(); islands=0\nfor r in range(4):\n    for c in range(5):\n        if grid[r][c]==\"1\" and (r,c) not in seen:\n            islands+=1; stack=[(r,c)]\n            while stack:\n                x,y=stack.pop()\n                if (x,y) in seen or not(0<=x<4 and 0<=y<5) or grid[x][y]==\"0\": continue\n                seen.add((x,y)); stack+=[(x+1,y),(x-1,y),(x,y+1),(x,y-1)]\nfor row in grid: print(row)\nprint(\"島の数:\",islands)\n"
   },
   {
    "name": "8クイーン配置パズル",
    "code": "# 遊び方: クイーン同士が利き合わない配置をバックトラックで探します\nsolutions=[]\ndef place(row,cols):\n    if row==8:\n        solutions.append(cols[:]); return\n    for c in range(8):\n        if all(c!=cc and abs(row-r)!=abs(c-cc) for r,cc in enumerate(cols)):\n            place(row+1,cols+[c])\nplace(0,[])\nprint(\"解の総数:\",len(solutions))\nfirst=solutions[0]\nfor r in range(8):\n    print(\"\".join(\"Q\" if first[r]==c else \".\" for c in range(8)))\n"
   },
   {
    "name": "ライツアウト・消灯パズル",
    "code": "# 遊び方: マスを押すと自分と上下左右が反転。全消灯が目標です\nboard=[[1,0,1],[0,1,0],[1,0,1]]\ndef press(b,r,c):\n    for dr,dc in [(0,0),(1,0),(-1,0),(0,1),(0,-1)]:\n        nr,nc=r+dr,c+dc\n        if 0<=nr<3 and 0<=nc<3: b[nr][nc]^=1\nfor row in board: print(row)\npress(board,1,1)\nprint(\"中央を押した後:\")\nfor row in board: print(row)\nprint(\"残りの点灯:\",sum(sum(row) for row in board))\n"
   },
   {
    "name": "はさみ将棋・挟んで取る",
    "code": "# 遊び方: 相手の駒を両側から挟むと取り除けます\nrow=list(\".●○○.\")  # ●が右端に置くと○○を挟める\nprint(\"置く前:\",\"\".join(row))\nrow[4]=\"●\"\n# 左方向に○が続き、その先が●なら挟み成立\ni=3; captured=[]\nwhile row[i]==\"○\":\n    captured.append(i); i-=1\nif row[i]==\"●\":\n    for j in captured: row[j]=\".\"\nprint(\"置いた後:\",\"\".join(row),\"取った駒:\",len(captured))\n"
   },
   {
    "name": "チェッカー・飛び越えて取る",
    "code": "# 遊び方: 斜めの相手駒を飛び越えた先が空いていれば取れます\nboard=[list(\"........\") for _ in range(8)]\nboard[5][2]=\"●\"; board[4][3]=\"○\"\nprint(\"黒(5,2)から右上へ跳ぶ:\")\nboard[3][4]=\"●\"; board[5][2]=\".\"; board[4][3]=\".\"\nfor row in board[2:7]: print(\"\".join(row))\nprint(\"白駒を1つ取って着地。続けば連続ジャンプ可能\")\nprint('相手側の端まで進むとキングになり後ろへも動けます')\nprint('取れる手があるときは必ず取るルールが一般的です')\n"
   },
   {
    "name": "ワードサーチ・単語を探す盤面",
    "code": "# 遊び方: 文字盤の中から単語を縦・横・斜めに探します\ngrid=[\"CATXX\",\"XXDXX\",\"XXOXX\",\"XXGXX\"]\nwords=[\"CAT\",\"DOG\"]\nfor word in words:\n    found=None\n    for r in range(4):\n        for c in range(5):\n            for dr,dc in [(0,1),(1,0),(1,1)]:\n                cells=[(r+dr*k,c+dc*k) for k in range(len(word))]\n                if all(0<=x<4 and 0<=y<5 for x,y in cells) and \\\n                   \"\".join(grid[x][y] for x,y in cells)==word:\n                    found=cells[0]\n    print(word,\"発見位置:\",found)\n"
   },
   {
    "name": "ドミノ配置・端の数字合わせ",
    "code": "# 遊び方: 列の両端どちらかと数字が合うドミノだけ置けます\nchain=[(3,5)]\nhand=[(5,2),(1,3),(4,6),(2,2)]\nfor a,b in hand:\n    left,right=chain[0][0],chain[-1][1]\n    if a==right or b==right: print((a,b),\"右端に置ける\")\n    elif a==left or b==left: print((a,b),\"左端に置ける\")\n    else: print((a,b),\"置けない\")\nprint(\"現在の列:\",chain)\n"
   },
   {
    "name": "パイプつなぎ・回転で水路完成",
    "code": "# 遊び方: パイプを回転させて入口から出口までつなげます\n# 各マスの開口方向（北0東1南2西3）\npipes={(0,0):{1,2},(0,1):{3,2},(1,1):{0,1},(1,2):{3,1}}\npos=(0,0); came_from=3; path=[pos]\nfor _ in range(10):\n    exits=pipes[pos]-{came_from}\n    if not exits: break\n    d=exits.pop()\n    dr,dc=[(-1,0),(0,1),(1,0),(0,-1)][d]\n    pos=(pos[0]+dr,pos[1]+dc); came_from=(d+2)%4; path.append(pos)\n    if pos not in pipes: break\nprint(\"水の経路:\",path)\nprint(\"出口に到達:\",path[-1]==(1,3))\n"
   },
   {
    "name": "ハノイの塔・円盤移動手順",
    "code": "# 遊び方: 大きい円盤の上に小さい円盤しか置けない移動パズル\ndef hanoi(n,src,dst,aux):\n    if n==0: return\n    hanoi(n-1,src,aux,dst)\n    print(f\"円盤{n}を {src}→{dst}\")\n    hanoi(n-1,aux,dst,src)\nhanoi(3,\"A\",\"C\",\"B\")\nprint(\"3枚なら最短7手（2の3乗-1）\")\n"
   }
  ]
 },
 "py75": {
  "label": "遊べるゲーム：対戦・勝負",
  "items": [
   {
    "name": "ニム・石取り必勝法",
    "code": "# 遊び方: 山から1〜3個取れる。最後を取った人の勝ち。4の倍数を残すのが鍵\nstones=14\nturn=\"あなた\"\nwhile stones>0:\n    take=stones%4 or 1  # 必勝戦略: 相手に4の倍数を残す\n    stones-=take\n    print(turn,\"が\",take,\"個取った 残り\",stones)\n    if stones==0: print(turn,\"の勝ち\"); break\n    turn=\"相手\" if turn==\"あなた\" else \"あなた\"\n"
   },
   {
    "name": "21到達カウントゲーム",
    "code": "# 遊び方: 交互に1〜3ずつ数を進め、21を言った人が負け\n# 必勝法: 相手に4,8,12,16,20を残す。後手のAIが実演します\nnum=0\nfor my in [2,3,1,2,1]:  # あなたのデモ回答\n    num+=my\n    print(\"あなたが\",num,\"まで進めた\")\n    target=(num//4+1)*4\n    num=target\n    print(\"AIが\",num,\"まで進めた\")\n    if num==20:\n        print(\"あなたは21を言うしかなく負け\"); break\n"
   },
   {
    "name": "100到達・加算読み合い",
    "code": "# 遊び方: 1〜10を足し合い、ちょうど100にした人が勝ち\n# 必勝法: 最初に1を足し、相手と合わせて11になる数を足し続ける\ntotal=1\nprint(\"Aが1足して合計1\")\nfor opp in [3,7,10,2,5,8,4,6,9]:\n    total+=opp\n    print(\"Bが\",opp,\"足して合計\",total)\n    mine=11-opp\n    total+=mine\n    print(\"Aが\",mine,\"足して合計\",total)\n    if total==100:\n        print(\"Aの勝ち\"); break\n"
   },
   {
    "name": "オークション入札対決",
    "code": "# 遊び方: 秘密入札で一番高い人が落札。ただし払いすぎ注意\nimport random\nrandom.seed(3)\nvalue=8000  # 本当の価値\nbids={\"あなた\":7500,\"相手A\":random.randint(5000,9500),\"相手B\":random.randint(5000,9500)}\nwinner=max(bids,key=bids.get)\nprint(\"入札:\",bids)\nprint(\"落札:\",winner,bids[winner],\"円 価値との差:\",value-bids[winner],\"円\")\n"
   },
   {
    "name": "価格当て・超えずに一番近い人",
    "code": "# 遊び方: 商品価格を超えずに最も近い予想をした人が勝ち\nprice=3480\nguesses={\"A\":3500,\"B\":3200,\"C\":3400,\"D\":2990}\nvalid={k:v for k,v in guesses.items() if v<=price}\nwinner=max(valid,key=valid.get)\nprint(\"正解価格:\",price,\"予想:\",guesses)\nprint(\"勝者:\",winner,\"（超えたAは失格）\")\nprint('超えたら失格なので、少し低めに予想するのが安全策')\nprint('全員超えた場合は一番近い人が勝つルールもあります')\n"
   },
   {
    "name": "囚人のジレンマ・協力と裏切り",
    "code": "# 遊び方: 両者協力が最善だが、裏切ると自分だけ得するジレンマ\npayoff={(\"協力\",\"協力\"):(3,3),(\"協力\",\"裏切\"):(0,5),\n        (\"裏切\",\"協力\"):(5,0),(\"裏切\",\"裏切\"):(1,1)}\nscore=[0,0]\n# 相手は前回のあなたの手を真似る（しっぺ返し戦略）\nmy_moves=[\"協力\",\"協力\",\"裏切\",\"協力\",\"協力\"]\nopp=\"協力\"\nfor my in my_moves:\n    a,b=payoff[(my,opp)]; score[0]+=a; score[1]+=b\n    print(\"あなた\",my,\"相手\",opp,\"→ 得点\",score)\n    opp=my\n"
   },
   {
    "name": "少数派ゲーム・少ない方に投票",
    "code": "# 遊び方: 多数派ではなく少数派に入った人だけが得点します\nvotes={\"A\":\"赤\",\"B\":\"赤\",\"C\":\"青\",\"D\":\"赤\",\"E\":\"青\",\"F\":\"赤\",\"G\":\"青\"}\nfrom collections import Counter\ncnt=Counter(votes.values())\nminority=min(cnt,key=cnt.get)\nprint(\"投票結果:\",dict(cnt))\nprint(\"少数派は\",minority,\"得点者:\",[k for k,v in votes.items() if v==minority])\nprint('みんなの読みを裏切る必要がある心理ゲームです')\nprint('同数なら引き分けで得点なしになります')\n"
   },
   {
    "name": "反応速度対決シミュレーション",
    "code": "# 遊び方: 合図のあと何ミリ秒で押せたか競います（フライングは失格）\nimport random\nrandom.seed(10)\nfor name in [\"あなた\",\"相手\"]:\n    times=[random.randint(180,340) for _ in range(3)]\n    print(name,\"記録(ms):\",times,\"最速:\",min(times))\nprint(\"人間の平均反応は約250ms。200ms以下はかなり速い\")\nprint('合図より前に押すフライングは失格です')\nprint('3回の平均で競うと偶然の影響が減ります')\n"
   },
   {
    "name": "タイピング対決・正確さと速さ",
    "code": "# 遊び方: 打った文字数とミスから実効速度を競います\ndef score(chars,seconds,misses):\n    return round((chars-misses*2)/seconds*60)\nfor name,chars,sec,miss in [(\"あなた\",180,60,4),(\"相手\",210,60,12)]:\n    print(name,\"実効速度:\",score(chars,sec,miss),\"文字/分\")\nprint(\"速くてもミスが多いと逆転されます\")\nprint('ミス1回は2文字分の減点として計算しています')\nprint('正確さを上げると実効速度が伸びます')\n"
   },
   {
    "name": "暗算対決・制限時間内正解数",
    "code": "# 遊び方: かけ算問題へのデモ回答で正解数と速さを競います\nproblems=[(7,8),(12,6),(9,9),(15,4),(13,7)]\nanswers={\"あなた\":[56,72,81,60,91],\"相手\":[56,70,81,60,90]}\nfor name,ans in answers.items():\n    correct=sum(1 for (a,b),x in zip(problems,ans) if a*b==x)\n    print(name,\"正解:\",correct,\"/\",len(problems))\nprint('同点なら回答時間の短い方が勝ちです')\nprint('12x6は10x6+2x6と分けると暗算しやすくなります')\n"
   },
   {
    "name": "記憶順番対決・光る順序再現",
    "code": "# 遊び方: 光った順番を覚えて同じ順に押します。長くなるほど難しい\nimport random\nrandom.seed(5)\nsequence=[random.choice([\"赤\",\"青\",\"黄\",\"緑\"]) for _ in range(6)]\nprint(\"光った順番:\",sequence)\ndemo_answer=sequence[:]\nprint(\"再現:\",demo_answer)\nprint(\"完全一致:\",demo_answer==sequence,\"得点:\",len(sequence)*10)\n"
   },
   {
    "name": "綱引き・連打パワー対決",
    "code": "# 遊び方: 連打数と持久力（後半の落ち込み）で綱の位置が動きます\nyou=[12,11,10,9,8]     # 1秒ごとの連打数\nopp=[10,10,10,10,10]\npos=0\nfor i,(a,b) in enumerate(zip(you,opp)):\n    pos+=a-b\n    print(i+1,\"秒目 綱の位置:\",pos,\"（正ならあなた側）\")\nprint(\"勝者:\",\"あなた\" if pos>0 else \"相手\" if pos<0 else \"引き分け\")\n"
   },
   {
    "name": "サッカーPK・方向読み合い",
    "code": "# 遊び方: キッカーとキーパーが左右中央のどこを選ぶか読み合います\nimport random\nrandom.seed(12)\ngoals=0\nfor kick in range(1,6):\n    shot=random.choice([\"左\",\"中央\",\"右\"])\n    keeper=random.choice([\"左\",\"中央\",\"右\"])\n    goal=shot!=keeper; goals+=goal\n    print(kick,\"本目 シュート\",shot,\"キーパー\",keeper,\"ゴール\" if goal else \"止めた\")\nprint(\"得点:\",goals,\"/5\")\n"
   },
   {
    "name": "野球・配球読み打席対決",
    "code": "# 遊び方: 球種を読み当てると長打、はずすと空振り。3ストライクで終了\nimport random\nrandom.seed(15)\npitches=[\"ストレート\",\"カーブ\",\"スライダー\",\"フォーク\"]\nstrikes=balls=hits=0\nwhile strikes<3 and hits==0:\n    pitch=random.choice(pitches)\n    guess=random.choice(pitches)\n    if guess==pitch:\n        hits+=1; print(pitch,\"を読み当ててヒット！\")\n    else:\n        strikes+=1; print(pitch,\"に空振り ストライク\",strikes)\nprint(\"結果:\",\"ヒット\" if hits else \"三振\")\n"
   },
   {
    "name": "テニススコア計算対決",
    "code": "# 遊び方: 15-30-40、デュース、アドバンテージの数え方を再現\npoints=[\"A\",\"B\",\"A\",\"A\",\"B\",\"B\",\"A\",\"B\",\"A\",\"A\"]\nscore={\"A\":0,\"B\":0}; names=[\"0\",\"15\",\"30\",\"40\"]\nfor p in points:\n    score[p]+=1\n    a,b=score[\"A\"],score[\"B\"]\n    if a>=4 and a-b>=2: print(\"Aがゲーム取得\"); break\n    if b>=4 and b-a>=2: print(\"Bがゲーム取得\"); break\n    label=\"デュース\" if a==b and a>=3 else \\\n          \"アドバンテージA\" if a==b+1 and a>=4 else \\\n          \"アドバンテージB\" if b==a+1 and b>=4 else \\\n          f\"{names[min(a,3)]}-{names[min(b,3)]}\"\n    print(p,\"が得点 →\",label)\n"
   },
   {
    "name": "ボウリングスコア計算",
    "code": "# 遊び方: ストライクとスペアのボーナス計算を再現します\nrolls=[10,7,3,9,0,10,0,8,8,2,0,6,10,10,10,8,1]\nscore=0; i=0; frames=[]\nfor frame in range(10):\n    if rolls[i]==10:\n        score+=10+rolls[i+1]+rolls[i+2]; i+=1\n    elif rolls[i]+rolls[i+1]==10:\n        score+=10+rolls[i+2]; i+=2\n    else:\n        score+=rolls[i]+rolls[i+1]; i+=2\n    frames.append(score)\nprint(\"各フレーム終了時点:\",frames)\nprint(\"最終スコア:\",score)\n"
   },
   {
    "name": "ダーツ501・ちょうど0で上がり",
    "code": "# 遊び方: 501から引いていき、ちょうど0にしないと上がれません\nscore=501\nthrows=[60,45,100,81,60,57,40,58]\nfor t in throws:\n    if score-t<0:\n        print(t,\"点はオーバーで無効 残り\",score); continue\n    score-=t; print(t,\"点 残り\",score)\n    if score==0: print(\"上がり！\"); break\n"
   },
   {
    "name": "チキンレース・止め時判断",
    "code": "# 遊び方: 進むほど得点が増えるが、限界を超えると全部失います\nimport random\nrandom.seed(20)\nlimit=random.randint(7,12)\nscore=0\nfor step in range(1,15):\n    if step>8:\n        print(step,\"歩目で止めた 得点:\",score); break\n    score+=step*10\n    print(step,\"歩目 得点\",score)\n    if step>=limit:\n        print(\"限界を超えて落下！得点0\"); score=0; break\nprint(\"本当の限界は\",limit,\"歩でした\")\n"
   },
   {
    "name": "属性相性ターン制バトル",
    "code": "# 遊び方: 炎は草に強いなど相性でダメージが変わるコマンドバトル\nchart={(\"炎\",\"草\"):2.0,(\"草\",\"水\"):2.0,(\"水\",\"炎\"):2.0,\n       (\"草\",\"炎\"):0.5,(\"水\",\"草\"):0.5,(\"炎\",\"水\"):0.5}\nfighters=[{\"名前\":\"ヒノコ\",\"属性\":\"炎\",\"HP\":60,\"攻撃\":18},\n          {\"名前\":\"ミズキ\",\"属性\":\"水\",\"HP\":60,\"攻撃\":16}]\nturn=0\nwhile all(f[\"HP\"]>0 for f in fighters):\n    atk=fighters[turn%2]; dfn=fighters[(turn+1)%2]\n    mult=chart.get((atk[\"属性\"],dfn[\"属性\"]),1.0)\n    dmg=int(atk[\"攻撃\"]*mult); dfn[\"HP\"]-=dmg\n    print(atk[\"名前\"],\"の攻撃 ダメージ\",dmg,\"(相性x\",mult,\")\",dfn[\"名前\"],\"HP\",max(dfn[\"HP\"],0))\n    turn+=1\nprint(\"勝者:\",[f[\"名前\"] for f in fighters if f[\"HP\"]>0])\n"
   },
   {
    "name": "スタミナ管理・剣と盾の駆け引き",
    "code": "# 遊び方: 攻撃はスタミナ消費、防御で回復。切れたら無防備です\nimport random\nrandom.seed(1)\nhp={\"あなた\":50,\"敵\":50}; stamina=10\nfor turn in range(1,15):\n    action=\"攻撃\" if stamina>=3 else \"防御\"\n    if action==\"攻撃\":\n        dmg=random.randint(6,12); hp[\"敵\"]-=dmg; stamina-=3\n        print(turn,action,\"ダメージ\",dmg,\"敵HP\",max(hp[\"敵\"],0),\"スタミナ\",stamina)\n    else:\n        stamina=min(10,stamina+5)\n        print(turn,action,\"スタミナ回復 →\",stamina)\n    if hp[\"敵\"]<=0: print(\"勝利！\"); break\n"
   },
   {
    "name": "しりとり対決・使える単語管理",
    "code": "# 遊び方: 前の単語の最後の文字から始まる単語だけ使えます\nwords=[\"りんご\",\"ごりら\",\"らっぱ\",\"ぱんだ\",\"だるま\",\"まくら\"]\nused=[]; last=None\nfor w in words:\n    if last and not w.startswith(last):\n        print(w,\"は\",last,\"から始まらないので負け\"); break\n    if w in used:\n        print(w,\"は使用済みで負け\"); break\n    used.append(w); last=w[-1]\n    print(w,\"→ 次は「\",last,\"」から\")\nprint(\"続いた単語数:\",len(used))\n"
   },
   {
    "name": "株価売買タイミング対決",
    "code": "# 遊び方: 値動きを見て買いと売りのタイミングで利益を競います\nprices=[100,105,98,112,120,115,130,125]\nbuy_day=min(range(len(prices)),key=lambda i:prices[i])\nsell_day=max(range(buy_day,len(prices)),key=lambda i:prices[i])\nprint(\"株価:\",prices)\nprint(\"最安で買う日:\",buy_day+1,\"日目\",prices[buy_day],\"円\")\nprint(\"その後の最高で売る日:\",sell_day+1,\"日目\",prices[sell_day],\"円\")\nprint(\"利益:\",prices[sell_day]-prices[buy_day],\"円（未来を知る反則技）\")\n"
   },
   {
    "name": "在庫経営・仕入れと売れ残り対決",
    "code": "# 遊び方: 仕入れすぎると廃棄損、少なすぎると機会損失が出ます\nimport random\nrandom.seed(30)\nfor order in [80,100,120]:\n    profit=0\n    random.seed(30)\n    for day in range(30):\n        demand=random.randint(70,130)\n        sold=min(order,demand)\n        profit+=sold*500-order*300\n    print(\"毎日\",order,\"個仕入れた場合の30日利益:\",profit,\"円\")\n"
   },
   {
    "name": "領地拡大・ダイス戦闘の確率",
    "code": "# 遊び方: 攻撃側3個・防御側2個のダイスを大きい順に比べて勝敗決定\nimport random\nrandom.seed(40)\natk=sorted([random.randint(1,6) for _ in range(3)],reverse=True)\ndfn=sorted([random.randint(1,6) for _ in range(2)],reverse=True)\nprint(\"攻撃側:\",atk,\"防御側:\",dfn)\nfor a,d in zip(atk,dfn):\n    print(a,\"vs\",d,\"→\",\"攻撃側勝ち\" if a>d else \"防御側勝ち（同点は防御有利）\")\n"
   },
   {
    "name": "同時出しトリックテイキング",
    "code": "# 遊び方: 全員が同時に出し、切り札かリード色で一番強い人が総取り\ntrump=\"♠\"; lead=\"♥\"\nplayed={\"A\":(\"♥\",10),\"B\":(\"♥\",13),\"C\":(\"♠\",2),\"D\":(\"♦\",14)}\ndef power(card):\n    suit,num=card\n    return (2,num) if suit==trump else (1,num) if suit==lead else (0,num)\nwinner=max(played,key=lambda k:power(played[k]))\nprint(\"切り札\",trump,\"リード\",lead,\"出た札:\",played)\nprint(\"勝者:\",winner,\"（小さい切り札が強い）\")\n"
   }
  ]
 },
 "py76": {
  "label": "遊べるゲーム：クイズ・知識",
  "items": [
   {
    "name": "四択クイズ・県庁所在地",
    "code": "# 遊び方: 4つの選択肢から1つ選ぶ基本形式（デモ回答入り）\nquiz=[(\"栃木県の県庁所在地は？\",[\"宇都宮市\",\"栃木市\",\"足利市\",\"小山市\"],0),\n      (\"北海道の道庁所在地は？\",[\"函館市\",\"札幌市\",\"旭川市\",\"釧路市\"],1)]\nscore=0\nfor q,choices,ans in quiz:\n    print(q,choices)\n    my=ans  # デモ回答\n    print(\"回答:\",choices[my],\"正解\" if my==ans else \"不正解\")\n    score+=my==ans\nprint(\"得点:\",score,\"/\",len(quiz))\n"
   },
   {
    "name": "穴埋めクイズ・ことわざ",
    "code": "# 遊び方: 空欄に入る言葉を当てる。ヒントは文字数だけ\nitems=[(\"石の上にも（　）年\",\"三\"),(\"（　）より証拠\",\"論\"),(\"塵も積もれば（　）となる\",\"山\")]\nfor text,ans in items:\n    print(text,\"ヒント:\",len(ans),\"文字\")\n    print(\"答え:\",ans)\nprint('ことわざは意味とセットで覚えると忘れにくい')\nprint('自分で遊ぶには items に問題を追加してください')\nprint('答えは三・論・山。意味も一緒に確認しましょう')\n"
   },
   {
    "name": "並べ替えクイズ・惑星の順序",
    "code": "# 遊び方: バラバラの惑星を太陽に近い順に並べ替えます\nshuffled=[\"火星\",\"水星\",\"木星\",\"金星\",\"地球\"]\ncorrect=[\"水星\",\"金星\",\"地球\",\"火星\",\"木星\"]\nprint(\"問題:\",shuffled)\nscore=sum(1 for a,b in zip(shuffled,correct) if a==b)\nprint(\"そのままの位置一致:\",score,\"正しい順序:\",correct)\nprint('水金地火木土天海の語呂合わせが定番です')\nprint('木星が一番大きく、水星が一番小さい惑星です')\n"
   },
   {
    "name": "正誤判定クイズ・○×連勝ボーナス",
    "code": "# 遊び方: ○×問題。連続正解でボーナス点が増えます\nquiz=[(\"富士山は日本一高い山である\",True),(\"日本で一番大きい湖は霞ヶ浦である\",False),\n      (\"1年はうるう年で366日になる\",True),(\"太陽は西から昇る\",False)]\nanswers=[True,False,True,True]  # デモ回答\nscore=streak=0\nfor (q,ans),my in zip(quiz,answers):\n    if my==ans:\n        streak+=1; score+=10*streak; print(q,\"→ 正解 連勝\",streak)\n    else:\n        streak=0; print(q,\"→ 不正解\")\nprint(\"合計得点:\",score)\n"
   },
   {
    "name": "段階ヒント連想クイズ",
    "code": "# 遊び方: ヒントが増えるほど得点が下がる連想ゲーム\nhints=[\"赤い果物です\",\"木になります\",\"ことわざにも出てきます\",\"医者いらずと言われます\"]\nanswer=\"りんご\"\nfor i,h in enumerate(hints):\n    print(\"ヒント\",i+1,\":\",h,\"今答えれば\",100-i*20,\"点\")\nprint(\"答え:\",answer)\nprint('早い段階で答えるほど高得点の駆け引きです')\nprint('自信がなければヒントを待つのも戦略です')\n"
   },
   {
    "name": "数値近似クイズ・誤差で得点",
    "code": "# 遊び方: 数値を予想し、正解との誤差が小さいほど高得点（実用の見積もり力）\nquestions=[(\"東京タワーの高さ(m)\",333,300),(\"富士山の高さ(m)\",3776,3800),\n           (\"1ドルは何円くらいか(例)\",150,145)]\nfor q,ans,guess in questions:\n    err=abs(guess-ans)/ans\n    point=max(0,100-int(err*500))\n    print(q,\"予想\",guess,\"正解\",ans,\"誤差\",round(err*100,1),\"% 得点\",point)\nprint('桁を外さない見積もりが実生活でも役立ちます')\nprint('誤差10%以内ならかなり良い見積もりです')\n"
   },
   {
    "name": "単位換算クイズ・長さと重さ",
    "code": "# 遊び方: 日常の単位換算を当てる実用クイズ（答え合わせ付き）\nitems=[(\"1kmは何m？\",1000),(\"2.5kgは何g？\",2500),(\"30cmは何mm？\",300),\n       (\"1.5Lは何mL？\",1500),(\"2時間は何分？\",120)]\nfor q,ans in items:\n    print(q,\"答え:\",ans)\nprint(\"コツ: km→mは1000倍、kg→gも1000倍、cm→mmは10倍\")\nprint('単位をそろえてから計算するのが間違い防止のコツ')\nprint('料理や工作でも単位換算は毎日使います')\n"
   },
   {
    "name": "おつり計算クイズ・買い物暗算",
    "code": "# 遊び方: 合計とおつりを暗算する実用クイズ\nitems=[(\"パン\",180),(\"牛乳\",240),(\"卵\",320)]\ntotal=sum(p for _,p in items)\nprint(\"買い物:\",items)\nprint(\"合計:\",total,\"円 1000円札のおつり:\",1000-total,\"円\")\ncoins={}\nrest=1000-total\nfor coin in [500,100,50,10,5,1]:\n    coins[coin],rest=divmod(rest,coin)\nprint(\"おつりの内訳:\",{k:v for k,v in coins.items() if v})\n"
   },
   {
    "name": "割引計算クイズ・何％引きが得か",
    "code": "# 遊び方: 「30%引き」と「500円引き」どちらが得か比べる実用クイズ\nfor price in [1000,2000,3000]:\n    a=price*0.7; b=price-500\n    print(price,\"円の品: 30%引き=\",int(a),\"円 500円引き=\",b,\"円 →\",\n          \"30%引きが得\" if a<b else \"500円引きが得\")\nprint(\"境目は約1667円。高い品ほど%引きが有利\")\nprint('買い物では値段ごとに計算し直すのが確実です')\nprint('税込み価格で比べる点も忘れずに')\n"
   },
   {
    "name": "速度と時間クイズ・到着時刻",
    "code": "# 遊び方: 距離÷速さで所要時間を出す実用クイズ\ntrips=[(\"徒歩4km/hで2km\",2,4),(\"自転車15km/hで30km\",30,15),\n       (\"車60km/hで90km\",90,60)]\nfor label,dist,speed in trips:\n    hours=dist/speed\n    print(label,\"→\",int(hours),\"時間\",int((hours%1)*60),\"分\")\nprint('時間=距離÷速さ、は旅行計画の基本式です')\nprint('休憩時間を足すと現実の到着時刻になります')\n"
   },
   {
    "name": "50:50ライフラインクイズ",
    "code": "# 遊び方: 困ったら不正解の選択肢を2つ消せるライフライン付き\nimport random\nrandom.seed(2)\nchoices=[\"酸素\",\"窒素\",\"二酸化炭素\",\"水素\"]\nanswer=1\nprint(\"空気の中で一番多い気体は？\",choices)\nwrong=[i for i in range(4) if i!=answer]\nremoved=random.sample(wrong,2)\nleft=[c for i,c in enumerate(choices) if i not in removed]\nprint(\"50:50使用後:\",left,\"答え:\",choices[answer])\n"
   },
   {
    "name": "ヒント購入クイズ・ポイント消費",
    "code": "# 遊び方: ヒントを買うと得点が減る。買わずに当てるか判断します\nscore=100\nhints=[(\"元素記号はFe\",30),(\"磁石にくっつく\",20),(\"赤さびができる\",10)]\nfor hint,cost in hints:\n    score-=cost\n    print(\"ヒント購入:\",hint,\"残り得点\",score)\nprint(\"答え: 鉄（買うほど得点が下がる）\")\nprint('安いヒントから買う順番も戦略になります')\nprint('買わずに当てれば満点です')\n"
   },
   {
    "name": "自信度申告クイズ・賭け点方式",
    "code": "# 遊び方: 自信がある問題ほど大きく賭ける。外すと賭け点を失います\nquiz=[(\"日本の首都は東京である\",True,50),(\"月は地球より大きい\",False,30),\n      (\"水は100℃で沸騰する（1気圧）\",True,10)]\nanswers=[True,True,True]\nscore=0\nfor (q,ans,bet),my in zip(quiz,answers):\n    score+=bet if my==ans else -bet\n    print(q,\"賭け\",bet,\"点 → 現在\",score,\"点\")\n"
   },
   {
    "name": "複数回答・部分点クイズ",
    "code": "# 遊び方: 当てはまるものを全部選ぶ。部分点と減点があります\ncorrect={\"りんご\",\"みかん\",\"ぶどう\"}\nchoices=[\"りんご\",\"にんじん\",\"みかん\",\"じゃがいも\",\"ぶどう\"]\nmy={\"りんご\",\"みかん\",\"にんじん\"}  # デモ回答\nhit=len(my&correct); miss=len(my-correct)\nprint(\"正解:\",correct,\"回答:\",my)\nprint(\"得点:\",hit*10-miss*5,\"点（正解+10、誤選択-5）\")\nprint('全部選ぶと誤選択の減点で損をする仕組みです')\nprint('自信のあるものだけ選ぶ判断が求められます')\n"
   },
   {
    "name": "マッチングクイズ・ペア接続",
    "code": "# 遊び方: 左と右の正しい組み合わせを線でつなぎます\nleft=[\"水素\",\"酸素\",\"炭素\",\"鉄\"]\nright=[\"Fe\",\"C\",\"H\",\"O\"]\nanswer={\"水素\":\"H\",\"酸素\":\"O\",\"炭素\":\"C\",\"鉄\":\"Fe\"}\nmy={\"水素\":\"H\",\"酸素\":\"O\",\"炭素\":\"Fe\",\"鉄\":\"C\"}\nfor k in left:\n    print(k,\"-\",my[k],\"正解\" if my[k]==answer[k] else f\"不正解（正しくは{answer[k]}）\")\nprint('消去法で最後のペアが自動で決まることもあります')\nprint('元素記号は原子番号の順に覚えると整理できます')\n"
   },
   {
    "name": "早押しクイズ・誤答ペナルティ",
    "code": "# 遊び方: 早く押すほど高得点だが、間違えると減点されます\nplayers=[(\"A\",1.2,True),(\"B\",0.8,False),(\"C\",2.0,True)]\nfor name,sec,correct in sorted(players,key=lambda x:x[1]):\n    point=int(100-sec*20) if correct else -30\n    print(name,sec,\"秒で回答\",\"正解\" if correct else \"誤答\",\"得点\",point)\nprint('問題文の途中で押す読み押しも技術のうちです')\nprint('誤答減点があると慎重さも必要になります')\nprint('最速でも誤答なら最下位になるのがこの形式です')\n"
   },
   {
    "name": "サバイバルクイズ・脱落方式",
    "code": "# 遊び方: 間違えた人から脱落していく勝ち残りクイズ\nplayers=[\"A\",\"B\",\"C\",\"D\",\"E\"]\n# 各問題で間違える人\nwrong=[{\"B\",\"E\"},{\"C\"},set(),{\"A\"}]\nfor i,w in enumerate(wrong,1):\n    players=[p for p in players if p not in w]\n    print(i,\"問目 残り:\",players)\n    if len(players)==1: break\nprint(\"優勝:\",players)\n"
   },
   {
    "name": "逆クイズ・答えから問題を作る",
    "code": "# 遊び方: 答えが先に示され、それに合う問題文を選ぶ逆形式\nanswer=\"宇都宮市\"\noptions=[\"栃木県の県庁所在地は？\",\"餃子で有名な栃木県の市は？\",\n         \"日光東照宮がある市は？\",\"栃木県で一番人口が多い市は？\"]\ncorrect={0,1,3}\nprint(\"答え:\",answer)\nfor i,q in enumerate(options):\n    print(q,\"→\",\"合う\" if i in correct else \"合わない\")\n"
   },
   {
    "name": "地図クイズ・方位と距離感覚",
    "code": "# 遊び方: 座標から方角と距離を推定する地理の実用クイズ\nimport math\nplaces={\"駅\":(0,0),\"学校\":(3,4),\"公園\":(-2,5),\"病院\":(6,-1)}\nbase=places[\"駅\"]\nfor name,(x,y) in places.items():\n    if name==\"駅\": continue\n    dist=math.hypot(x-base[0],y-base[1])\n    direction=(\"北\" if y>0 else \"南\" if y<0 else \"\")+(\"東\" if x>0 else \"西\" if x<0 else \"\")\n    print(name,\"は駅から\",direction,\"へ約\",round(dist,1),\"km\")\n"
   },
   {
    "name": "暦クイズ・うるう年と曜日感覚",
    "code": "# 遊び方: うるう年の規則を当てる暦の実用クイズ\ndef leap(y):\n    return y%4==0 and (y%100!=0 or y%400==0)\nfor y in [2024,2025,2000,1900,2100]:\n    print(y,\"年は\",\"うるう年（366日）\" if leap(y) else \"平年（365日）\")\nprint(\"100で割れる年は例外、400で割れる年はうるう年\")\nprint('地球の公転が約365.24日のため調整が必要です')\nprint('2月29日生まれの人は平年は2月28日か3月1日に祝います')\n"
   },
   {
    "name": "色混ぜクイズ・三原色",
    "code": "# 遊び方: 絵の具の三原色を混ぜると何色になるか当てる\nmix={frozenset([\"赤\",\"青\"]):\"紫\",frozenset([\"赤\",\"黄\"]):\"橙\",\n     frozenset([\"青\",\"黄\"]):\"緑\",frozenset([\"赤\",\"青\",\"黄\"]):\"茶色っぽい色\"}\nfor colors,result in mix.items():\n    print(\"+\".join(sorted(colors)),\"→\",result)\nprint(\"光の三原色（赤・緑・青）は混ぜると白になる点が違う\")\nprint('絵の具は混ぜるほど暗く、光は混ぜるほど明るくなります')\nprint('印刷のインクはシアン・マゼンタ・イエローが基本です')\n"
   },
   {
    "name": "音階クイズ・ドレミの周波数",
    "code": "# 遊び方: 音が1オクターブ上がると周波数が2倍になる仕組みクイズ\nbase=261.63  # ド(C4)\nnotes=[\"ド\",\"レ\",\"ミ\",\"ファ\",\"ソ\",\"ラ\",\"シ\",\"ド\"]\nsteps=[0,2,4,5,7,9,11,12]\nfor name,s in zip(notes,steps):\n    freq=base*(2**(s/12))\n    print(name,round(freq,1),\"Hz\")\nprint(\"半音上がるごとに約1.059倍\")\n"
   },
   {
    "name": "防災クイズ・行動選択シナリオ",
    "code": "# 遊び方: 状況ごとに正しい行動を選ぶシナリオ形式\nscenes=[(\"地震で揺れている最中\",[\"まず頭を守る\",\"すぐ外へ走る\",\"エレベーターで降りる\"],0),\n        (\"火事で煙が充満\",[\"立って走る\",\"姿勢を低くして避難\",\"窓を開けて待つ\"],1),\n        (\"大雨で川が増水\",[\"川を見に行く\",\"高い場所へ避難\",\"地下道を通る\"],1)]\nfor scene,choices,ans in scenes:\n    print(scene,\"→ 正しい行動:\",choices[ans])\nprint('正しい行動を事前に決めておくことが命を守ります')\nprint('家族で避難場所を共有しておきましょう')\n"
   },
   {
    "name": "論理クイズ・三段論法",
    "code": "# 遊び方: 前提から結論が正しく導けるか判定します\n# 前提: すべての猫は哺乳類 / タマは猫 → タマは哺乳類（正しい）\n# 前提: すべての猫は哺乳類 / ポチは哺乳類 → ポチは猫（誤り: 犬かも）\ncases=[(\"すべての猫は哺乳類。タマは猫。→タマは哺乳類\",True),\n       (\"すべての猫は哺乳類。ポチは哺乳類。→ポチは猫\",False),\n       (\"雨なら地面が濡れる。雨が降った。→地面が濡れる\",True),\n       (\"雨なら地面が濡れる。地面が濡れている。→雨が降った\",False)]\nfor text,valid in cases:\n    print(text,\"判定:\",\"正しい推論\" if valid else \"誤った推論\")\n"
   },
   {
    "name": "カテゴリ選択クイズ・得意分野で倍率",
    "code": "# 遊び方: カテゴリを選んでから答える。苦手分野は得点倍率が高い\ncategories={\"地理\":(10,\"日本一高い山は富士山\"),\"歴史\":(20,\"江戸幕府を開いたのは徳川家康\"),\n            \"科学\":(30,\"水の化学式はH2O\")}\nchoice=\"科学\"  # デモ選択\npoint,fact=categories[choice]\nprint(\"選んだカテゴリ:\",choice,\"得点倍率の基準:\",point,\"点\")\nprint(\"問題の答え:\",fact)\nprint(\"正解なら\",point,\"点獲得\")\n"
   }
  ]
 },
 "py77": {
  "label": "遊べるゲーム：迷路・探索",
  "items": [
   {
    "name": "壁迷路を最短経路で脱出",
    "code": "# movesを変えると自分で歩けます（U上 D下 L左 R右）。今は自動で最短路をたどるデモです\nmaze=[\"#######\",\"#S....#\",\"#.##..#\",\"#...#G#\",\"#######\"]\nfrom collections import deque\nstart=(1,1); goal=(3,5); q=deque([start]); prev={start:None}\nwhile q:\n    y,x=q.popleft()\n    for dy,dx in [(-1,0),(1,0),(0,-1),(0,1)]:\n        n=(y+dy,x+dx)\n        if n not in prev and maze[n[0]][n[1]]!=\"#\": prev[n]=(y,x); q.append(n)\npath=[]; cur=goal\nwhile cur: path.append(cur); cur=prev[cur]\npath=path[::-1]\nfor i,(y,x) in enumerate(path):\n    print(f\"{i}歩目 ({y},{x})\")\nprint(\"ゴール到達！ 合計\",len(path)-1,\"歩\")"
   },
   {
    "name": "鍵を取ってから扉を開ける迷路",
    "code": "# 鍵なしでは扉を通れない迷路。movesを書き換えて遊べます\ngrid=[list(r) for r in [\"########\",\"#S..K#G#\",\"#.##.#.#\",\"#....D.#\",\"########\"]]\ny,x=1,1; has_key=False; moves=\"RRRDDLLLRRR\"\nfor i,m in enumerate(moves,1):\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; ny,nx=y+dy,x+dx; cell=grid[ny][nx]\n    if cell==\"#\": print(i,m,\"壁にぶつかった\"); continue\n    if cell==\"D\" and not has_key: print(i,m,\"鍵がなくて扉が開かない\"); continue\n    y,x=ny,nx\n    if cell==\"K\": has_key=True; grid[y][x]=\".\"; print(i,m,\"鍵を入手！\")\n    elif cell==\"D\": print(i,m,\"鍵で扉を開けた\")\n    elif cell==\"G\": print(i,m,\"脱出成功！\"); break\n    else: print(i,m,\"位置\",y,x)\nprint(\"鍵所持:\",has_key)"
   },
   {
    "name": "霧の中を少しずつ開拓する探索",
    "code": "# 周囲1マスしか見えない霧のマップ。歩くほど地図が開けます\nworld=[\".....T\",\".##.#.\",\"..#...\",\".#.##.\",\"S.....\"]\nseen=set(); y,x=4,0\nfor m in \"RRUURRUURR\":\n    for dy in(-1,0,1):\n        for dx in(-1,0,1):\n            if 0<=y+dy<5 and 0<=x+dx<6: seen.add((y+dy,x+dx))\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]\n    if world[y+dy][x+dx]!=\"#\": y,x=y+dy,x+dx\n    print(\"移動\",m,\"現在地\",y,x,\"開拓率\",round(len(seen)/30*100),\"%\")\nprint(\"見えた地図（?は未開拓）\")\nfor r in range(5): print(\"\".join(world[r][c] if (r,c) in seen else \"?\" for c in range(6)))"
   },
   {
    "name": "一方通行の扉だらけの迷路",
    "code": "# > は右向きにしか通れない一方通行。逆走すると戻されます\ngrid=[list(r) for r in [\"#######\",\"#S.>..#\",\"#.###.#\",\"#..G<.#\",\"#######\"]]\ny,x=1,1\nfor i,m in enumerate(\"RRRDDLL\",1):\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; ny,nx=y+dy,x+dx; cell=grid[ny][nx]\n    if cell==\"#\": print(i,m,\"壁\"); continue\n    if cell==\">\" and m!=\"R\": print(i,m,\"一方通行に逆らえない\"); continue\n    if cell==\"<\" and m!=\"L\": print(i,m,\"一方通行に逆らえない\"); continue\n    y,x=ny,nx; print(i,m,\"→\",y,x, \"ゴール！\" if cell==\"G\" else \"\")"
   },
   {
    "name": "ワープポータルで飛ぶ迷路",
    "code": "# 同じ文字のポータル同士がつながっています\ngrid=[list(r) for r in [\"########\",\"#S.#.a.#\",\"#..#.#.#\",\"#.a..#G#\",\"########\"]]\nportals={}\nfor r in range(5):\n    for c in range(8):\n        if grid[r][c]==\"a\": portals.setdefault(\"a\",[]).append((r,c))\ny,x=1,1\nfor i,m in enumerate(\"DDRRRRUURR\",1):\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; ny,nx=y+dy,x+dx\n    if grid[ny][nx]==\"#\": print(i,m,\"壁\"); continue\n    y,x=ny,nx\n    if grid[y][x]==\"a\":\n        other=[p for p in portals[\"a\"] if p!=(y,x)][0]; print(i,m,\"ポータルで\",other,\"へワープ！\"); y,x=other\n    else: print(i,m,\"→\",y,x, \"ゴール！\" if grid[y][x]==\"G\" else \"\")"
   },
   {
    "name": "巡回する見張りを避けて進む",
    "code": "# 見張りは決まった順路を巡回します。待つ(W)タイミングが大事\npatrol=[(1,3),(1,4),(1,5),(1,4)]; y,x=1,1; goal=(1,6)\nfor turn,m in enumerate(\"WRRRRR\"):\n    guard=patrol[turn%len(patrol)]\n    if m==\"R\": x+=1\n    print(f\"ターン{turn} 自分{x} 見張り{guard[1]}\", \"待機\" if m==\"W\" else \"前進\")\n    if x==guard[1]: print(\"見つかった！\"); break\n    if (y,x)==goal: print(\"見張りをかわして脱出！\"); break"
   },
   {
    "name": "氷の上を滑り続けるパズル迷路",
    "code": "# 氷では壁に当たるまで止まれません。止まる場所を逆算します\ngrid=[\"######\",\"#S...#\",\"#.##.#\",\"#...G#\",\"######\"]\ny,x=1,1\nfor m in \"RD\":\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]\n    while grid[y+dy][x+dx]!=\"#\": y,x=y+dy,x+dx\n    print(m,\"方向へ滑って停止:\",y,x)\nprint(\"ゴール到達:\",grid[y][x]==\"G\")"
   },
   {
    "name": "箱を押して的へ運ぶ倉庫番",
    "code": "# 箱の向こう側が空いていないと押せません\ngrid=[list(r) for r in [\"#######\",\"#.....#\",\"#.B.*.#\",\"#..P..#\",\"#######\"]]\npy,px=3,3; by,bx=2,2\nfor m in \"UURR\":\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; ny,nx=py+dy,px+dx\n    if (ny,nx)==(by,bx):\n        if grid[by+dy][bx+dx]==\"#\": print(m,\"箱の先が壁で押せない\"); continue\n        by,bx=by+dy,bx+dx; print(m,\"箱を押した→\",by,bx)\n    py,px=ny,nx\n    for r in range(5):\n        print(\"\".join(\"P\" if (r,c)==(py,px) else \"B\" if (r,c)==(by,bx) else grid[r][c] for c in range(7)))\n    print()\nprint(\"箱が的に乗った:\",grid[by][bx]==\"*\")"
   },
   {
    "name": "爆弾で壁を壊して進む迷路",
    "code": "# 壊せる壁(x)は爆弾を消費して破壊できます。爆弾は2個だけ\ngrid=[list(r) for r in [\"########\",\"#S.x.xG#\",\"#.####.#\",\"#......#\",\"########\"]]\ny,x=1,1; bombs=2\nfor m in \"RRRRRR\":\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; ny,nx=y+dy,x+dx; cell=grid[ny][nx]\n    if cell==\"#\": print(m,\"壊せない壁\"); continue\n    if cell==\"x\":\n        if bombs==0: print(m,\"爆弾切れ！\"); continue\n        bombs-=1; grid[ny][nx]=\".\"; print(m,\"壁を爆破！ 残り爆弾\",bombs)\n    y,x=ny,nx; print(\"位置\",y,x,\"ゴール！\" if cell==\"G\" else \"\")"
   },
   {
    "name": "水位が上がる前に逃げる迷路",
    "code": "# 毎ターン水位が1段上がります。低い場所にいると流されます\ngrid=[\"....G\",\".##..\",\"..#..\",\"S....\"]\ny,x=3,0\nfor turn,m in enumerate(\"RRRUURR\"):\n    water_row=3-turn//2\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]\n    if grid[y+dy][x+dx]!=\"#\": y,x=y+dy,x+dx\n    print(f\"ターン{turn} 位置({y},{x}) 水面は{water_row}行目まで\")\n    if y>=water_row and turn>=2: print(\"水に追いつかれた！\"); break\n    if grid[y][x]==\"G\": print(\"高台へ脱出成功！\"); break"
   },
   {
    "name": "音の反響で宝の距離を探る",
    "code": "# 掘るたびに宝までの距離が「近い/遠い」で返ります\nimport random; random.seed(7)\ntreasure=(random.randrange(6),random.randrange(6)); guesses=[(0,0),(3,3),(5,1),(2,4),(4,4)]\nprint(\"宝は6x6のどこか。手がかりで絞り込みます\")\nfor i,(y,x) in enumerate(guesses,1):\n    d=abs(y-treasure[0])+abs(x-treasure[1])\n    hint=\"命中！\" if d==0 else \"すぐ近く\" if d<=2 else \"近い\" if d<=4 else \"遠い\"\n    print(i,\"回目\",(y,x),hint)\nprint(\"宝の場所は\",treasure)"
   },
   {
    "name": "地雷を避けて数字を読む探索",
    "code": "# 開けたマスの数字は周囲の地雷の数。推論して安全地帯を広げます\nmines={(0,3),(2,1),(3,4)}; opened=[(0,0),(0,1),(1,0),(1,1),(1,2),(2,2),(3,3)]\ndef around(y,x): return sum((y+dy,x+dx) in mines for dy in(-1,0,1) for dx in(-1,0,1))\nfor y,x in opened: print((y,x),\"を開けた 周囲の地雷:\",around(y,x))\nprint(\"盤面（数字=周囲の地雷数, .=未開封）\")\nfor r in range(4):\n    print(\" \".join(str(around(r,c)) if (r,c) in opened else \".\" for c in range(5)))\nprint(\"地雷を踏まずに\",len(opened),\"マス開拓\")"
   },
   {
    "name": "はしごで上下の階を行き来する迷路",
    "code": "# Hははしご。上下移動ははしごの上でのみ可能です\ngrid=[list(r) for r in [\"########\",\"#....#G#\",\"#.##H#.#\",\"#S...#.#\",\"########\"]]\ny,x=3,1\nfor m in \"RRRUURR\":\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; ny,nx=y+dy,x+dx\n    if m in \"UD\" and grid[y][x]!=\"H\" and grid[ny][nx]!=\"H\":\n        print(m,\"はしごがないと上下できない\"); continue\n    if grid[ny][nx]==\"#\": print(m,\"壁\"); continue\n    y,x=ny,nx; print(m,\"→\",y,x,\"ゴール！\" if grid[y][x]==\"G\" else \"\")"
   },
   {
    "name": "重力とジャンプで進む横スクロール探索",
    "code": "# 足場がないと落下し、ジャンプで段差を越えます\ngrid=[\"..........\",\"........G.\",\"....###...\",\"..#.......\",\"S.##......\",\"##########\"]\ny,x=4,0\nfor m in \"RRJRRJRR\":\n    if m==\"J\":\n        y-=2; x+=1; print(\"ジャンプして段差を越えた\")\n    else:\n        x+=1\n    while y+1<6 and grid[y+1][x] not in \"#G\" and grid[y][x]!=\"#\":\n        if grid[y+1][x]==\"#\": break\n        y+=1\n        if grid[y+1][x]==\"#\": break\n    print(m,\"位置\",y,x)\nprint(\"ゴール到達:\",grid[y][x]==\"G\" or x>=8)"
   },
   {
    "name": "ロープの長さで届く範囲が決まる探索",
    "code": "# 支点からロープの長さ以内しか移動できません。支点を付け替えて進みます\nanchors=[(0,0),(0,4),(0,8)]; rope=4; y,x=3,0; ai=0\nfor target in [(3,2),(2,4),(3,6),(2,8)]:\n    ay,ax=anchors[ai]; d=((target[0]-ay)**2+(target[1]-ax)**2)**0.5\n    if d<=rope: y,x=target; print(target,\"へ移動OK（支点からの距離\",round(d,1),\")\")\n    else:\n        ai+=1; print(\"届かないので支点を\",anchors[ai],\"へ付け替え\"); y,x=target; print(target,\"へ移動OK\")\nprint(\"崖を渡り切った！ 現在地\",y,x)"
   },
   {
    "name": "鏡で光を曲げて扉のセンサーを開く",
    "code": "# / と \\\\ の鏡で光線を曲げ、センサー(S)に当てると扉が開きます\ngrid=[list(r) for r in [\"......\",\"L../..\",\"...#..\",\"...\\\\S.\",\"......\"]]\ny,x=1,0; dy,dx=0,1\nfor step in range(12):\n    y,x=y+dy,x+dx; cell=grid[y][x]\n    print(\"光線→\",y,x,cell)\n    if cell==\"S\": print(\"センサー反応！ 扉が開いた\"); break\n    if cell==\"/\": dy,dx=-dx,-dy\n    elif cell==\"\\\\\": dy,dx=dx,dy\n    elif cell==\"#\": print(\"壁に当たって消えた\"); break"
   },
   {
    "name": "スイッチで開閉が入れ替わる扉の迷路",
    "code": "# スイッチを踏むたび A扉とB扉の開閉が入れ替わります\ngrid=[list(r) for r in [\"#########\",\"#S.!A.BG#\",\"#########\"]]\ny,x=1,1; a_open=False\nfor m in \"RRRRRRR\":\n    nx=x+1; cell=grid[y][nx]\n    if cell==\"A\" and not a_open: print(\"A扉は閉まっている\"); continue\n    if cell==\"B\" and a_open: print(\"B扉は閉まっている\"); continue\n    x=nx\n    if cell==\"!\": a_open=not a_open; print(\"スイッチ！ A扉\", \"開\" if a_open else \"閉\", \"/ B扉\", \"閉\" if a_open else \"開\")\n    else: print(\"→\",x,cell,\"ゴール！\" if cell==\"G\" else \"\")"
   },
   {
    "name": "体力を配分してコインを集める探索",
    "code": "# 歩くたび体力が減り、休憩所(+)で回復。どのコインを諦めるか判断します\ngrid=[\"S.o..o\",\".##.#.\",\"..+..o\",\"o.#..G\"]\ny,x=0,0; stamina=8; coins=0\nfor m in \"RRDDDDRRURR\":\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; ny,nx=y+dy,x+dx\n    if not(0<=ny<4 and 0<=nx<6) or grid[ny][nx]==\"#\": print(m,\"進めない\"); continue\n    if stamina==0: print(\"体力切れで動けない\"); break\n    y,x=ny,nx; stamina-=1; cell=grid[y][x]\n    if cell==\"o\": coins+=1; print(m,\"コイン入手！ 計\",coins,\"体力\",stamina)\n    elif cell==\"+\": stamina=8; print(m,\"休憩所で体力全回復\")\n    else: print(m,\"→\",y,x,\"体力\",stamina)\nprint(\"結果 コイン\",coins,\"枚 ゴール:\",grid[y][x]==\"G\")"
   },
   {
    "name": "追ってくる敵から逃げ切る探索",
    "code": "# 1手進むごとに敵も1手近づきます。壁を使って距離を稼ぎます\ngrid=[\"#######\",\"#S...G#\",\"#.###.#\",\"#E....#\",\"#######\"]\npy,px=1,1; ey,ex=3,1\nfor m in \"RRRR\":\n    px+=1\n    # 敵はマンハッタン距離が縮む方向へ\n    cands=[(ey+dy,ex+dx) for dy,dx in[(-1,0),(1,0),(0,-1),(0,1)] if grid[ey+dy][ex+dx]!=\"#\"]\n    ey,ex=min(cands,key=lambda p:abs(p[0]-py)+abs(p[1]-px))\n    print(\"自分\",py,px,\"敵\",ey,ex)\n    if (py,px)==(ey,ex): print(\"捕まった！\"); break\n    if grid[py][px]==\"G\": print(\"逃げ切って脱出！\"); break"
   },
   {
    "name": "二人を切り替えて両方のスイッチを踏む",
    "code": "# AとBを切り替えて操作。両方が同時にスイッチ上だと扉が開きます\npos={\"A\":(1,1),\"B\":(3,1)}; switches={\"A\":(1,4),\"B\":(3,4)}\nplan=[(\"A\",\"RRR\"),(\"B\",\"RR\")]\nfor who,moves in plan:\n    y,x=pos[who]\n    for m in moves: x+=1; print(who,\"が右へ →\",y,x)\n    pos[who]=(y,x)\nboth=all(pos[k]==switches[k] for k in pos)\nprint(\"両方のスイッチを踏んでいる:\",both)\nprint(\"扉が開いた！\" if both else \"まだ開かない\")"
   },
   {
    "name": "足場が崩れていく一本道の探索",
    "code": "# 通ったマスは崩れて戻れません。行き止まりに入ると詰みます\ngrid=[list(r) for r in [\"#######\",\"#S....#\",\"#.###.#\",\"#....G#\",\"#######\"]]\ny,x=1,1\nfor m in \"RRRRDDLLLL\":\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; ny,nx=y+dy,x+dx\n    if grid[ny][nx] in \"#x\": print(m,\"崩れた場所には戻れない\"); continue\n    grid[y][x]=\"x\"; y,x=ny,nx; print(m,\"→\",y,x,\"ゴール！\" if grid[y][x]==\"G\" else \"\")\nfor row in grid: print(\"\".join(row))"
   },
   {
    "name": "盤面を回転させて重力で進む迷路",
    "code": "# 盤面を回すと重力の向きが変わり、玉が転がります\ngrid=[list(r) for r in [\"#####\",\"#S..#\",\"#.##G\",\"#...#\",\"#####\"]]\ny,x=1,1\nfor rot in [\"右回転\",\"下向き\",\"左回転\"]:\n    dy,dx={\"右回転\":(0,1),\"下向き\":(1,0),\"左回転\":(0,-1)}[rot]\n    while grid[y+dy][x+dx]!=\"#\": y,x=y+dy,x+dx\n    print(rot,\"→ 玉は\",y,x,\"で停止\")\nprint(\"ゴール到達:\",grid[y][x]==\"G\")"
   },
   {
    "name": "見えない壁をぶつかって覚える迷路",
    "code": "# 壁は見えません。ぶつかった場所を地図に記録しながら進みます\nwalls={(1,2),(2,2),(2,3)}; known=set(); y,x=1,0\nfor m in \"RRDRRR\":\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; ny,nx=y+dy,x+dx\n    if (ny,nx) in walls:\n        known.add((ny,nx)); print(m,\"ゴツン！ 壁を発見して記録\",ny,nx); continue\n    y,x=ny,nx; print(m,\"進めた →\",y,x)\nprint(\"覚えた壁の地図:\")\nfor r in range(4): print(\"\".join(\"#\" if (r,c) in known else \"P\" if (r,c)==(y,x) else \".\" for c in range(5)))"
   },
   {
    "name": "匂いの濃さをたどって獲物を追う",
    "code": "# 匂いは獲物に近いほど濃い。濃くなる方向だけを頼りに追跡します\nprey=(4,5); y,x=0,0\ndef smell(y,x): return max(0,10-(abs(y-prey[0])+abs(x-prey[1])))\nfor step in range(12):\n    print(f\"{step}歩目 ({y},{x}) 匂いの濃さ {smell(y,x)}\")\n    if (y,x)==prey: print(\"獲物を見つけた！\"); break\n    moves=[(y+dy,x+dx) for dy,dx in[(-1,0),(1,0),(0,-1),(0,1)] if 0<=y+dy<6 and 0<=x+dx<6]\n    y,x=max(moves,key=lambda p:smell(*p))"
   },
   {
    "name": "三つの階を巡って宝物を集める探索",
    "code": "# 階段で階を移動し、各階の宝を集めてから脱出します\nfloors={1:[\"S..T\",\".##.\",\"..>.\"],2:[\"T...\",\".##.\",\"..<.\"],3:[\"..T.\",\".##G\",\"..<.\"]}\nfloor=1; y,x=0,0; treasures=0\nroute=[(0,3),(2,2),(0,0),(2,2),(0,2),(1,3)]\nfor ty,tx in route:\n    y,x=ty,tx; cell=floors[floor][y][x]\n    if cell==\"T\": treasures+=1; print(f\"{floor}階で宝入手！ 計{treasures}\")\n    elif cell==\">\": floor+=1; print(\"階段を上がって\",floor,\"階へ\")\n    elif cell==\"<\": floor-=1; print(\"階段を下りて\",floor,\"階へ\")\n    elif cell==\"G\": print(\"宝\",treasures,\"個を持って脱出！\")\nprint(\"最終結果: 宝\",treasures,\"個\")"
   }
  ]
 },
 "py78": {
  "label": "遊べるゲーム：パズル・配置",
  "items": [
   {
    "name": "スライドパズルで数字をそろえる",
    "code": "# 空きマスと隣の数字を入れ替えて 1 2 3 / 4 5 6 / 7 8 の順にします\nboard=[[1,2,3],[4,0,6],[7,5,8]]\ndef show(): [print(\" \".join(str(v) if v else \".\" for v in r)) for r in board]\nshow()\nfor m in \"DRL\":  # 空きマスの移動方向\n    y,x=[(r,c) for r in range(3) for c in range(3) if board[r][c]==0][0]\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; ny,nx=y+dy,x+dx\n    if 0<=ny<3 and 0<=nx<3:\n        board[y][x],board[ny][nx]=board[ny][nx],0; print(m,\"へスライド\"); show()\nprint(\"完成:\",board==[[1,2,3],[4,5,6],[7,8,0]])"
   },
   {
    "name": "押すと周囲も反転するライト消し",
    "code": "# 押したマスと上下左右が反転します。全て消すのが目標\nlights=[[1,1,0],[1,0,1],[0,1,1]]\ndef press(y,x):\n    for dy,dx in[(0,0),(-1,0),(1,0),(0,-1),(0,1)]:\n        if 0<=y+dy<3 and 0<=x+dx<3: lights[y+dy][x+dx]^=1\nfor y,x in[(0,0),(2,2),(1,1)]:\n    press(y,x); print((y,x),\"を押した\")\n    for r in lights: print(\"\".join(\"●\" if v else \"○\" for v in r))\nprint(\"残りの点灯:\",sum(map(sum,lights)))"
   },
   {
    "name": "行の手がかりで絵を描くノノグラム",
    "code": "# 手がかりは「連続して塗るマスの数」。列の手がかりと照合します\nrows=[[2],[1,1],[3],[1],[2]]; cols=[[2],[3],[2],[1]]\ngrid=[[0]*4 for _ in range(5)]\nanswer=[[1,1,0,0],[1,0,1,0],[1,1,1,0],[0,1,0,0],[0,1,1,0]]\nfor r in range(5):\n    grid[r]=answer[r][:]; print(\"行の手がかり\",rows[r],\"→\",\"\".join(\"■\" if v else \"□\" for v in grid[r]))\ndef clue(line):\n    out=[]; n=0\n    for v in line+[0]:\n        if v: n+=1\n        elif n: out.append(n); n=0\n    return out\nprint(\"列の手がかりと一致:\",[clue([grid[r][c] for r in range(5)]) for c in range(4)]==cols)"
   },
   {
    "name": "数独の行と列と箱をチェックする",
    "code": "# 数字を置く前に、同じ行・列・3x3箱に重複がないか調べます\nboard=[[5,3,0,0,7,0,0,0,0],[6,0,0,1,9,5,0,0,0],[0,9,8,0,0,0,0,6,0],\n[8,0,0,0,6,0,0,0,3],[4,0,0,8,0,3,0,0,1],[7,0,0,0,2,0,0,0,6],\n[0,6,0,0,0,0,2,8,0],[0,0,0,4,1,9,0,0,5],[0,0,0,0,8,0,0,7,9]]\ndef ok(y,x,n):\n    return n not in board[y] and all(board[r][x]!=n for r in range(9)) and \\\n        all(board[y//3*3+dy][x//3*3+dx]!=n for dy in range(3) for dx in range(3))\nfor y,x,n in[(0,2,4),(0,3,6),(2,0,1),(0,2,5)]:\n    print((y,x),\"に\",n,\"→\",\"置ける\" if ok(y,x,n) else \"重複するので置けない\")\n    if ok(y,x,n): board[y][x]=n\nfor r in board: print(\" \".join(str(v) if v else \".\" for v in r))"
   },
   {
    "name": "落ちるブロックでラインを消す",
    "code": "# ブロックを落として横一列そろえるとラインが消えます\nboard=[[0]*6 for _ in range(6)]\nfor x in range(5): board[5][x]=1\ndef drop(col,width=1):\n    y=5\n    while y>=0 and any(board[y][col+i] for i in range(width)): y-=1\n    for i in range(width): board[y][col+i]=1\n    print(\"列\",col,\"に落下 →\",y,\"行目で停止\")\ndrop(5)\ncleared=[r for r in board if all(r)]\nboard=[r for r in board if not all(r)]; board=[[0]*6 for _ in cleared]+board\nprint(len(cleared),\"ライン消去！ 得点\",len(cleared)*100)\nfor r in board: print(\"\".join(\"■\" if v else \"□\" for v in r))"
   },
   {
    "name": "3つそろえて消すマッチパズル",
    "code": "# 隣同士を入れ替えて同じ色を3つ並べると消えて上が落ちてきます\nimport random; random.seed(3)\nboard=[list(\"ABCA\"),list(\"BCAB\"),list(\"AABC\"),list(\"CBAA\")]\nboard[2][0],board[2][1]=board[2][1],board[2][0]\nfor r in board: print(\"\".join(r))\nscore=0\nfor r in range(4):\n    run=1\n    for c in range(1,5):\n        if c<4 and board[r][c]==board[r][c-1]: run+=1\n        else:\n            if run>=3: score+=run*10; print(r,\"行目で\",run,\"個そろって消去\")\n            run=1\nprint(\"得点:\",score)"
   },
   {
    "name": "パイプを回して水を通す",
    "code": "# パイプを回転させ、入口から出口まで水の道をつなぎます\n# 各マスは開いている方向の集合。回すと方向が時計回りにずれます\npipes=[[{\"R\"},{\"L\",\"R\"},{\"D\",\"R\"}],[{\"U\",\"R\"},{\"L\",\"R\"},{\"U\"}]]\ndef rotate(s): return {{\"U\":\"R\",\"R\":\"D\",\"D\":\"L\",\"L\":\"U\"}[d] for d in s}\npipes[0][2]=rotate(pipes[0][2]); print(\"右上のパイプを回転:\",sorted(pipes[0][2]))\n# 水の流れをたどる\ny,x,come=0,0,None; visited=[]\nfor _ in range(9):\n    visited.append((y,x))\n    nxt=None\n    for d,(dy,dx) in{\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}.items():\n        if d in pipes[y][x] and (y+dy,x+dx)!=come and 0<=y+dy<2 and 0<=x+dx<3:\n            rev={\"U\":\"D\",\"D\":\"U\",\"L\":\"R\",\"R\":\"L\"}[d]\n            if rev in pipes[y+dy][x+dx]: nxt=(y+dy,x+dx)\n    if not nxt: break\n    come=(y,x); y,x=nxt\nprint(\"水の通ったマス:\",visited,\"出口到達:\",(y,x)==(1,2))"
   },
   {
    "name": "限られた板で橋を架ける",
    "code": "# 板の長さの合計で川幅を渡れるか。継ぎ目には杭が必要です\nriver=10; planks=[4,3,4]; piles=2\npos=0\nfor i,p in enumerate(planks):\n    pos+=p; print(i+1,\"枚目 長さ\",p,\"→\",pos,\"m地点まで到達\")\n    if pos<river:\n        if piles: piles-=1; print(\"  継ぎ目に杭を打った（残り\",piles,\"本）\")\n        else: print(\"  杭が足りない！\"); break\nprint(\"対岸到達:\",pos>=river,\"余った長さ:\",pos-river)"
   },
   {
    "name": "積み木タワーの重心バランス",
    "code": "# ずらして積むと重心が土台から外れて倒れます\nblocks=[(0,4),(0.5,4),(1.0,4),(1.8,4)]  # (中心のずれ, 幅)\ntotal=0; moment=0\nfor i,(center,w) in enumerate(blocks):\n    total+=1; moment+=center; gravity=moment/total\n    base_left,base_right=blocks[0][0]-2,blocks[0][0]+2\n    print(i+1,\"段目 重心\",round(gravity,2),\"土台の範囲\",base_left,\"〜\",base_right)\nprint(\"倒れない:\",base_left<=gravity<=base_right)"
   },
   {
    "name": "色を広げて盤面を染め上げる",
    "code": "# 左上から色を変えると、つながった同色エリアが広がります\nboard=[list(\"AAB\"),list(\"ABB\"),list(\"CCC\")]\ndef flood(new):\n    old=board[0][0]; stack=[(0,0)]; seen=set()\n    while stack:\n        y,x=stack.pop()\n        if (y,x) in seen or board[y][x]!=old: continue\n        seen.add((y,x)); board[y][x]=new\n        stack+=[(y+dy,x+dx) for dy,dx in[(-1,0),(1,0),(0,-1),(0,1)] if 0<=y+dy<3 and 0<=x+dx<3]\n    return len(seen)\nfor color in \"BC\":\n    n=flood(color); print(color,\"に染めて\",n,\"マスに拡大\")\n    for r in board: print(\"\".join(r))\nprint(\"全て同じ色:\",len({v for r in board for v in r})==1)"
   },
   {
    "name": "文字を並べ替えて単語を作るアナグラム",
    "code": "# 与えられた文字を全部使って単語を作ります。辞書にあるか判定\nletters=\"listen\"; dictionary={\"silent\",\"enlist\",\"tin\",\"nest\",\"stone\"}\nguesses=[\"silent\",\"stone\",\"nest\"]\nfor g in guesses:\n    uses_all=sorted(g)==sorted(letters)\n    print(g,\"→\",\"全文字使用で正解！\" if uses_all and g in dictionary else \"文字が合わない\" if not uses_all else \"辞書にない\")\nprint(\"作れる単語:\",[w for w in dictionary if sorted(w)==sorted(letters)])\nprint(\"文字数:\",len(letters),\"使える文字:\",sorted(set(letters)))"
   },
   {
    "name": "荷物を箱に詰めるパッキング",
    "code": "# 大きさの違う荷物を、隙間なく箱へ詰められるか試します\nbox_w,box_h=6,4; shelf=[0]*box_w\nitems=[(3,2),(2,2),(1,4),(2,1),(3,1)]\nfor w,h in items:\n    placed=False\n    for x in range(box_w-w+1):\n        top=max(shelf[x:x+w])\n        if top+h<=box_h:\n            for i in range(x,x+w): shelf[i]=top+h\n            print(f\"{w}x{h} を x={x} に配置\"); placed=True; break\n    if not placed: print(f\"{w}x{h} は入らない\")\nprint(\"各列の高さ:\",shelf,\"使用率\",round(sum(w*h for w,h in items)/(box_w*box_h)*100),\"%\")"
   },
   {
    "name": "ナイトで全マスを巡る騎士の旅",
    "code": "# 将棋の桂馬のような動きで、同じマスを踏まずに全マス訪問\nsize=5; visited={(0,0)}; y,x=0,0\nfor step in range(24):\n    moves=[(y+dy,x+dx) for dy,dx in[(-2,-1),(-2,1),(-1,-2),(-1,2),(1,-2),(1,2),(2,-1),(2,1)]\n           if 0<=y+dy<size and 0<=x+dx<size and (y+dy,x+dx) not in visited]\n    if not moves: print(step,\"手目で行き止まり\"); break\n    # 次の選択肢が少ないマスを優先（ワーンズドルフ法）\n    def options(p): return sum(0<=p[0]+dy<size and 0<=p[1]+dx<size and (p[0]+dy,p[1]+dx) not in visited\n                               for dy,dx in[(-2,-1),(-2,1),(-1,-2),(-1,2),(1,-2),(1,2),(2,-1),(2,1)])\n    y,x=min(moves,key=options); visited.add((y,x))\nprint(\"訪問したマス:\",len(visited),\"/\",size*size)\nfor r in range(size): print(\"\".join(\"■\" if (r,c) in visited else \"□\" for c in range(size)))"
   },
   {
    "name": "クイーン同士が取れない配置",
    "code": "# 縦・横・斜めにぶつからないようクイーンを置きます\nn=8; cols=[]\ndef solve(row):\n    if row==n: return True\n    for c in range(n):\n        if all(c!=cc and abs(row-r)!=abs(c-cc) for r,cc in enumerate(cols)):\n            cols.append(c)\n            if solve(row+1): return True\n            cols.pop()\n    return False\nsolve(0)\nfor r in range(n): print(\"\".join(\"Q\" if cols[r]==c else \".\" for c in range(n)))\nprint(n,\"個のクイーン配置完了\")"
   },
   {
    "name": "ドミノで盤面を敷き詰める",
    "code": "# 2マスのドミノで盤面を覆います。黒白の数が合わないと不可能\nboard=[[0]*4 for _ in range(3)]; board[0][0]=1  # 1マス欠けた盤面\nblack=sum((r+c)%2==0 for r in range(3) for c in range(4) if not board[r][c])\nwhite=sum((r+c)%2==1 for r in range(3) for c in range(4) if not board[r][c])\nprint(\"黒マス\",black,\"白マス\",white)\nprint(\"ドミノは黒白1つずつ覆うので、数が違うと敷き詰め不可能:\",black!=white)\n# 欠けなし盤面なら横向きに並べられる\nprint(\"欠けなし4x3なら\",4*3//2,\"枚で敷き詰め可能\")"
   },
   {
    "name": "川渡りパズル（狼・山羊・キャベツ）",
    "code": "# ボートには1つだけ乗せられます。放置すると食べられてしまいます\nleft={\"狼\",\"山羊\",\"キャベツ\"}; right=set(); boat=\"左\"\ndef danger(side):\n    return (\"狼\" in side and \"山羊\" in side) or (\"山羊\" in side and \"キャベツ\" in side)\nfor carry in [\"山羊\",None,\"狼\",\"山羊\",\"キャベツ\",None,\"山羊\"]:\n    src,dst=(left,right) if boat==\"左\" else (right,left)\n    if carry: src.remove(carry); dst.add(carry)\n    boat=\"右\" if boat==\"左\" else \"左\"\n    print(\"運んだ:\",carry or \"空\",\"左岸:\",sorted(left),\"右岸:\",sorted(right))\n    away=left if boat==\"右\" else right\n    if danger(away): print(\"食べられた！\"); break\nelse: print(\"全員無事に渡れた！\")"
   },
   {
    "name": "水差しで正確な量を測る",
    "code": "# 5Lと3Lの水差しで4Lを測ります。移し替えの手順が鍵\na,b=0,0  # 5L, 3L\nsteps=[\"5Lを満タン\",\"5→3へ移す\",\"3Lを空に\",\"5→3へ移す\",\"5Lを満タン\",\"5→3へ移す\"]\nfor s in steps:\n    if s==\"5Lを満タン\": a=5\n    elif s==\"3Lを空に\": b=0\n    else:\n        move=min(a,3-b); a-=move; b+=move\n    print(s,\"→ 5L差し:\",a,\"3L差し:\",b)\nprint(\"4L測れた:\",a==4)"
   },
   {
    "name": "ハノイの塔を最小手数で移す",
    "code": "# 大きい円盤の上に小さい円盤しか置けません\npegs={\"A\":[3,2,1],\"B\":[],\"C\":[]}; moves=0\ndef hanoi(n,src,dst,aux):\n    global moves\n    if n==0: return\n    hanoi(n-1,src,aux,dst)\n    disk=pegs[src].pop(); pegs[dst].append(disk); moves+=1\n    print(f\"{moves}手目 円盤{disk}: {src}→{dst}  状態\",pegs)\n    hanoi(n-1,aux,dst,src)\nhanoi(3,\"A\",\"C\",\"B\")\nprint(\"完了！ 手数\",moves,\"（最小手数\",2**3-1,\")\")"
   },
   {
    "name": "色の組み合わせを当てるマスターマインド",
    "code": "# 位置も色も合えば黒、色だけ合えば白のヒントが返ります\nsecret=[\"赤\",\"青\",\"緑\",\"黄\"]\nfor guess in[[\"赤\",\"緑\",\"青\",\"紫\"],[\"赤\",\"青\",\"黄\",\"緑\"],[\"赤\",\"青\",\"緑\",\"黄\"]]:\n    black=sum(g==s for g,s in zip(guess,secret))\n    white=sum(min(guess.count(c),secret.count(c)) for c in set(guess))-black\n    print(guess,\"黒\",black,\"白\",white,\"正解！\" if black==4 else \"\")\nprint(\"答えは\",secret)\nprint(\"ヒントの読み方: 黒は位置も色も一致、白は色だけ一致\")"
   },
   {
    "name": "天秤で重いコインを見つける",
    "code": "# 9枚中1枚だけ重い。天秤2回で特定する手順を試します\ncoins=[1,1,1,1,1,1,1,1,2]\ndef weigh(a,b):\n    sa,sb=sum(coins[i] for i in a),sum(coins[i] for i in b)\n    return \"左が重い\" if sa>sb else \"右が重い\" if sb>sa else \"つり合う\"\nprint(\"1回目 [0,1,2] vs [3,4,5]:\",weigh([0,1,2],[3,4,5]))\nprint(\"→ 重いのは残りの[6,7,8]の中\")\nprint(\"2回目 [6] vs [7]:\",weigh([6],[7]))\nprint(\"→ つり合うので重いのは8番のコイン\")"
   },
   {
    "name": "歯車の回転方向を伝える",
    "code": "# かみ合う歯車は逆向きに回り、大きさで速度が変わります\ngears={\"A\":(10,1),\"B\":(20,None),\"C\":(10,None),\"D\":(30,None)}  # 歯数, 向き\nlinks=[(\"A\",\"B\"),(\"B\",\"C\"),(\"C\",\"D\")]\ndirection={\"A\":1}; speed={\"A\":60}\nfor a,b in links:\n    direction[b]=-direction[a]\n    speed[b]=speed[a]*gears[a][0]/gears[b][0]\n    print(a,\"→\",b,\"向き\",\"時計回り\" if direction[b]>0 else \"反時計回り\",\"速度\",round(speed[b],1),\"rpm\")"
   },
   {
    "name": "スイッチ回路でランプを点ける",
    "code": "# AND・OR・NOTを組み合わせた回路。入力の組み合わせで結果が変わります\ndef circuit(a,b,c):\n    return (a and b) or (not c)\nfor a in[0,1]:\n    for b in[0,1]:\n        for c in[0,1]:\n            print(f\"A={a} B={b} C={c} → ランプ{'点灯' if circuit(a,b,c) else '消灯'}\")\nprint(\"式: (AかつB) または (Cでない)\")"
   },
   {
    "name": "落として4つ並べるコネクトフォー",
    "code": "# 列を選ぶと駒が底に落ちます。縦横斜め4つで勝ち\nboard=[[\".\"]*7 for _ in range(6)]\ndef drop(col,mark):\n    for r in range(5,-1,-1):\n        if board[r][col]==\".\": board[r][col]=mark; return r\nfor col,mark in[(3,\"○\"),(3,\"×\"),(2,\"○\"),(4,\"×\"),(1,\"○\"),(5,\"×\"),(0,\"○\")]:\n    r=drop(col,mark); print(mark,\"を列\",col,\"へ →\",r,\"行目に着地\")\nfor row in board: print(\"\".join(row))\nprint(\"○が横に4つ並んで勝利:\", \"○○○○\" in \"\".join(board[5]))"
   },
   {
    "name": "同じ数字を合体させる2048",
    "code": "# 左へ寄せると同じ数字が合体して2倍になります\nrow=[2,2,4,4]\ndef slide(r):\n    nums=[v for v in r if v]; out=[]; i=0; gained=0\n    while i<len(nums):\n        if i+1<len(nums) and nums[i]==nums[i+1]:\n            out.append(nums[i]*2); gained+=nums[i]*2; i+=2\n        else: out.append(nums[i]); i+=1\n    return out+[0]*(4-len(out)),gained\nnew,gained=slide(row)\nprint(\"前:\",row,\"左へスライド後:\",new,\"獲得点:\",gained)\nnew2,g2=slide(new); print(\"もう一度:\",new2,\"獲得点:\",g2)"
   },
   {
    "name": "車をずらして出口を開ける脱出パズル",
    "code": "# 車は向きの方向にしか動けません。赤い車を右の出口へ\n# 盤面6x6、車は (行,列,長さ,向き)\ncars={\"赤\":(2,1,2,\"横\"),\"青\":(0,3,3,\"縦\"),\"緑\":(4,0,2,\"横\"),\"黄\":(2,4,2,\"縦\")}\ndef occupied(exclude=None):\n    cells=set()\n    for name,(r,c,l,d) in cars.items():\n        if name==exclude: continue\n        for i in range(l): cells.add((r+i,c) if d==\"縦\" else (r,c+i))\n    return cells\nfor name,step in[(\"青\",-1),(\"黄\",1),(\"黄\",1),(\"赤\",1),(\"赤\",1),(\"赤\",1)]:\n    r,c,l,d=cars[name]; nr,nc=(r+step,c) if d==\"縦\" else (r,c+step)\n    cells=[(nr+i,nc) if d==\"縦\" else (nr,nc+i) for i in range(l)]\n    if any(not(0<=y<6 and 0<=x<6) for y,x in cells) or occupied(name)&set(cells):\n        print(name,\"は動けない\"); continue\n    cars[name]=(nr,nc,l,d); print(name,\"を移動 →\",nr,nc)\nprint(\"赤い車が出口に到達:\",cars[\"赤\"][1]+cars[\"赤\"][2]>=6)"
   }
  ]
 },
 "py79": {
  "label": "遊べるゲーム：記憶・反射・タイピング",
  "items": [
   {
    "name": "光る順番を覚えるサイモンゲーム",
    "code": "# 毎ラウンド1つずつ増える光の順番を、そのまま繰り返します\nimport random; random.seed(5)\ncolors=[\"赤\",\"青\",\"緑\",\"黄\"]; sequence=[]; player_mistakes={4}\nfor round_no in range(1,7):\n    sequence.append(random.choice(colors))\n    print(f\"ラウンド{round_no} 光った順:\",sequence)\n    answer=sequence[:] if round_no not in player_mistakes else sequence[:-1]+[\"紫\"]\n    if answer!=sequence:\n        print(\"間違えた！ ゲーム終了。到達ラウンド\",round_no); break\n    print(\"正しく再現できた\")"
   },
   {
    "name": "カードの位置を覚える神経衰弱",
    "code": "# 2枚めくって同じ絵なら獲得。外れたカードの位置を覚えるのが鍵\ncards=[\"★\",\"●\",\"▲\",\"★\",\"■\",\"●\",\"▲\",\"■\"]; known={}; matched=set(); pairs=0\nfor a,b in[(0,1),(0,3),(1,5),(2,4),(2,6),(4,7)]:\n    print(a,\"番\",cards[a],\"と\",b,\"番\",cards[b],\"をめくった\")\n    known[a],known[b]=cards[a],cards[b]\n    if cards[a]==cards[b]:\n        matched|={a,b}; pairs+=1; print(\"  そろった！ 計\",pairs,\"組\")\n    else: print(\"  外れ。位置を覚えた:\",known)\nprint(\"獲得ペア:\",pairs,\"/\",len(cards)//2)"
   },
   {
    "name": "数字列を逆順に思い出す",
    "code": "# 見えた数字列を逆から答えます。長くなるほど難しくなります\nimport random; random.seed(9)\nfor length in range(3,8):\n    seq=[random.randrange(10) for _ in range(length)]\n    answer=seq[::-1] if length<7 else seq  # 最後は間違えるデモ\n    print(\"表示:\",seq,\"回答:\",answer,\"正解\" if answer==seq[::-1] else \"不正解（逆順でなかった）\")\nprint(\"覚え方のコツ: 2〜3個ずつ区切って覚える\")\n\nprint(\"長さが増えるほど難しくなります\")"
   },
   {
    "name": "英単語タイピングの速度と正確さ",
    "code": "# 入力した文字数とミスから、速度（疑似秒）と正確率を計算します\nwords=[\"python\",\"keyboard\",\"memory\",\"challenge\"]\ntyped=[\"python\",\"keybaord\",\"memory\",\"challenge\"]; ticks=[12,18,11,20]  # 疑似時間\ntotal_chars=0; total_time=0; correct=0\nfor w,t,sec in zip(words,typed,ticks):\n    hits=sum(a==b for a,b in zip(w,t)); correct+=hits; total_chars+=len(w); total_time+=sec\n    print(w,\"入力:\",t,\"一致\",hits,\"/\",len(w),\"文字\")\nprint(\"正確率\",round(correct/total_chars*100),\"%  速度\",round(total_chars/total_time*10,1),\"文字/10秒\")"
   },
   {
    "name": "かなをローマ字に変換して打つ",
    "code": "# 表示された日本語をローマ字で入力します。変換表で判定\ntable={\"さ\":\"sa\",\"く\":\"ku\",\"ら\":\"ra\",\"ね\":\"ne\",\"こ\":\"ko\",\"と\":\"to\",\"り\":\"ri\"}\nword=\"さくら\"; typed=\"sakura\"\nexpected=\"\".join(table[ch] for ch in word)\nprint(\"お題:\",word,\"正しいローマ字:\",expected)\nprint(\"入力:\",typed,\"正解！\" if typed==expected else \"不正解\")\nfor ch in word: print(ch,\"=\",table[ch])\nprint(\"次のお題「ねこ」=\", \"\".join(table[ch] for ch in \"ねこ\"))"
   },
   {
    "name": "現れた的を素早く押す反射テスト",
    "code": "# 的が出てから押すまでの疑似ティック数を測ります（疑似時間で測ります）\nimport random; random.seed(2)\nreactions=[]\nfor i in range(5):\n    appear=random.randrange(5,15); press=appear+random.randrange(2,6)\n    reactions.append(press-appear)\n    print(i+1,\"回目 的出現ティック\",appear,\"押したティック\",press,\"反応\",press-appear)\nprint(\"平均反応:\",round(sum(reactions)/len(reactions),1),\"ティック 最速:\",min(reactions))"
   },
   {
    "name": "モグラたたきで出た穴を叩く",
    "code": "# 3x3の穴からモグラが出ます。出ている間に叩けば得点\nimport random; random.seed(4)\nscore=0; hammer=[0,4,8,2,6,1,3,7,5,0]\nfor turn in range(10):\n    mole=random.randrange(9); hit=hammer[turn]==mole\n    if hit: score+=10\n    grid=[\".\" ]*9; grid[mole]=\"M\"\n    print(\"/\".join(\"\".join(grid[i:i+3]) for i in range(0,9,3)), \"叩いた穴\",hammer[turn],\"命中！\" if hit else \"空振り\")\nprint(\"得点:\",score)"
   },
   {
    "name": "リズムの拍に合わせて叩く",
    "code": "# 拍のタイミングに近いほど高得点。ずれを判定します\nbeats=[0,4,8,12,16,20]; taps=[0,5,8,11,17,24]\nscore=0\nfor beat,tap in zip(beats,taps):\n    diff=abs(beat-tap)\n    judge=\"完璧\" if diff==0 else \"良い\" if diff==1 else \"ミス\"\n    pts={\"完璧\":100,\"良い\":50,\"ミス\":0}[judge]; score+=pts\n    print(\"拍\",beat,\"叩いた\",tap,\"ずれ\",diff,judge,pts,\"点\")\nprint(\"合計:\",score,\"/\",len(beats)*100)"
   },
   {
    "name": "文字と色が食い違うストループ課題",
    "code": "# 文字の意味ではなく「色」を答えます。脳が引っかかる課題です\ncards=[(\"赤\",\"青\"),(\"緑\",\"緑\"),(\"青\",\"黄\"),(\"黄\",\"赤\")]  # (文字, 実際の色)\nanswers=[\"青\",\"緑\",\"青\",\"赤\"]\nscore=0\nfor (word,color),ans in zip(cards,answers):\n    ok=ans==color; score+=ok\n    print(f\"文字は「{word}」色は{color} 回答{ans} →\",\"正解\" if ok else \"文字につられた！\")\nprint(\"正解数:\",score,\"/\",len(cards))"
   },
   {
    "name": "たくさんの文字から違う1つを探す",
    "code": "# 似た文字の中に1つだけ違う文字が隠れています\nimport random; random.seed(6)\ngrid=[[\"あ\"]*8 for _ in range(5)]; y,x=random.randrange(5),random.randrange(8)\ngrid[y][x]=\"お\"\nfor row in grid: print(\"\".join(row))\nguess=(2,3)\nprint(\"予想\",guess,\"→\",\"見つけた！\" if guess==(y,x) else f\"外れ。正解は{(y,x)}\")\nprint(\"探し方: 行ごとに左から順に見るのが速い\")"
   },
   {
    "name": "一瞬見えた数字の欠けを探す",
    "code": "# 1から10のうち1つ欠けています。記憶と照合して答えます\nimport random; random.seed(8)\nmissing=random.randrange(1,11); shown=[n for n in range(1,11) if n!=missing]\nrandom.shuffle(shown)\nprint(\"見えた数字:\",shown)\nanswer=sum(range(1,11))-sum(shown)\nprint(\"合計の差から欠けた数字は\",answer,\"正解:\",answer==missing)\nprint(\"1から10の合計は\",sum(range(1,11)))"
   },
   {
    "name": "買い物リストを妨害の後に思い出す",
    "code": "# リストを見た後、別の計算を挟んでから思い出します\nshopping=[\"牛乳\",\"卵\",\"パン\",\"りんご\",\"チーズ\",\"米\"]\nprint(\"覚えるリスト:\",shopping)\nprint(\"妨害課題: 17+25=\",17+25,\" 8x6=\",8*6)\nrecalled=[\"牛乳\",\"パン\",\"卵\",\"りんご\",\"米\"]\nhit=[x for x in recalled if x in shopping]\nprint(\"思い出せた:\",hit,len(hit),\"/\",len(shopping))\nprint(\"忘れたもの:\",[x for x in shopping if x not in recalled])"
   },
   {
    "name": "記号の位置を盤面ごと覚える",
    "code": "# 記号が置かれた位置を覚えて、隠れた後に答えます\nboard=[[\".\",\"★\",\".\"],[\"●\",\".\",\"▲\"],[\".\",\"■\",\".\"]]\nfor row in board: print(\"\".join(row))\nprint(\"（盤面を隠しました）\")\nanswers={\"★\":(0,1),\"●\":(1,0),\"▲\":(1,2),\"■\":(2,0)}\nscore=0\nfor r in range(3):\n    for c in range(3):\n        if board[r][c]!=\".\":\n            ok=answers[board[r][c]]==(r,c); score+=ok\n            print(board[r][c],\"の回答\",answers[board[r][c]],\"正解\" if ok else f\"不正解（正しくは{(r,c)}）\")\nprint(\"正解数:\",score,\"/4\")"
   },
   {
    "name": "音の高さの並びをまねる",
    "code": "# ドレミの並びを聞いて、同じ順に鍵盤を押します\nmelody=[\"ド\",\"ミ\",\"ソ\",\"ミ\",\"ラ\",\"ソ\"]\nplayed=[\"ド\",\"ミ\",\"ソ\",\"ミ\",\"ソ\",\"ソ\"]\nfor i,(a,b) in enumerate(zip(melody,played),1):\n    print(i,\"音目 お手本\",a,\"演奏\",b,\"○\" if a==b else \"× ここで間違えた\")\nprint(\"お手本どおり:\",melody==played)\nprint(\"正しく演奏できた音:\",sum(a==b for a,b in zip(melody,played)),\"/\",len(melody))\n\nprint(\"間違えた位置から練習し直すのがコツ\")"
   },
   {
    "name": "打ち間違いを直しながら入力する",
    "code": "# バックスペースで消して直す過程も含めて入力を再現します\nkeys=list(\"pythn\")+[\"BS\"]+list(\"on\")  # pythn → nを消して on\ntext=\"\"\nfor k in keys:\n    if k==\"BS\": text=text[:-1]; print(\"バックスペース →\",text)\n    else: text+=k; print(k,\"を入力 →\",text)\nprint(\"完成:\",text,\"目標と一致:\",text==\"python\")\nprint(\"キー入力の総数:\",len(keys))"
   },
   {
    "name": "暗算を連続で答えるスピード計算",
    "code": "# 計算問題に次々答え、連続正解でボーナスが付きます\nimport random; random.seed(11)\nscore=0; streak=0\nfor i in range(6):\n    a,b=random.randrange(2,20),random.randrange(2,20)\n    answer=a+b if i<5 else a+b+1\n    if answer==a+b:\n        streak+=1; pts=10+streak*2; score+=pts; print(f\"{a}+{b}={answer} 正解 {pts}点（連続{streak}）\")\n    else:\n        streak=0; print(f\"{a}+{b} 回答{answer} 不正解（正しくは{a+b}）\")\nprint(\"合計得点:\",score)"
   },
   {
    "name": "アルファベットの順に欠けを埋める",
    "code": "# 順番に並んだ文字の欠けた場所を答えます\nimport string\nseq=list(string.ascii_lowercase[:12]); missing=seq.pop(5)\nprint(\"表示:\",\" \".join(seq))\nanswer=\"f\"\nprint(\"欠けている文字の回答:\",answer,\"正解:\",answer==missing)\nprint(\"前後は\",seq[4],\"と\",seq[5],\"の間\")\nprint(\"aからlまでの12文字でした\")"
   },
   {
    "name": "左右対称の模様を写し取る",
    "code": "# 左半分の模様を、左右対称になるよう右半分へ写します\nleft=[[1,0,1],[0,1,0],[1,1,0]]\nfull=[row+row[::-1] for row in left]\nfor row in full: print(\"\".join(\"■\" if v else \"□\" for v in row))\nprint(\"左右対称になっている:\",all(r==r[::-1] for r in full))\nprint(\"塗られたマスの数:\",sum(map(sum,full)))\nprint(\"対称軸は中央の縦線\")\n\nprint(\"右半分は左半分の鏡像です\")"
   },
   {
    "name": "目標の秒数で止めるストップウォッチ",
    "code": "# 疑似ティックで時間を進め、ちょうど10.00秒で止める挑戦\ntarget=1000  # 10.00秒を1000ティックとする\nfor press in[987,1000,1015]:\n    diff=press-target\n    print(f\"止めた時刻 {press/100:.2f}秒 ずれ {diff/100:+.2f}秒\",\n          \"ぴったり！\" if diff==0 else \"早い\" if diff<0 else \"遅い\")\nprint(\"目標は10.00秒ちょうど\")\nprint(\"体内時計で数えるのがコツ\")"
   },
   {
    "name": "言葉を覚えながら数を数える二重課題",
    "code": "# 単語を覚えたまま、別の数え上げをしてから答えます\nword=\"ひまわり\"\nprint(\"覚える単語:\",word)\ncount=0\nfor n in range(1,21):\n    if n%3==0: count+=1\nprint(\"妨害課題: 1〜20で3の倍数は\",count,\"個\")\nanswer=\"ひまわり\"\nprint(\"覚えていた単語:\",answer,\"正解:\",answer==word)"
   },
   {
    "name": "一瞬の点の数を数える",
    "code": "# 盤面に散らばった点の数を、数え上げで確かめます\nimport random; random.seed(13)\ngrid=[[\".\" ]*8 for _ in range(4)]; dots=0\nfor _ in range(9):\n    y,x=random.randrange(4),random.randrange(8)\n    if grid[y][x]==\".\": grid[y][x]=\"●\"; dots+=1\nfor row in grid: print(\"\".join(row))\nguess=8\nprint(\"予想\",guess,\"個 実際\",dots,\"個\",\"正解！\" if guess==dots else \"惜しい\")"
   },
   {
    "name": "最後の文字でつなぐしりとり",
    "code": "# 前の単語の最後の文字から始まる単語をつなぎます。「ん」で負け\nwords=[\"りんご\",\"ごりら\",\"らっぱ\",\"ぱんだ\",\"だるま\",\"まくら\"]\nused=set(); prev=None\nfor w in words:\n    if prev and w[0]!=prev[-1]: print(w,\"は\",prev,\"につながらない\"); break\n    if w in used: print(w,\"は使用済み\"); break\n    if w.endswith(\"ん\"): print(w,\"「ん」で負け\"); break\n    used.add(w); print(prev or \"開始\",\"→\",w); prev=w\nelse: print(len(words),\"語つながった！\")"
   },
   {
    "name": "長文を区切って打つチェックポイント",
    "code": "# 長い文章を区切りごとに打ち、進み具合を表示します\nchunks=[\"the quick \",\"brown fox \",\"jumps over \",\"the lazy dog\"]\ntyped=[\"the quick \",\"brown fox \",\"jumps ovre \",\"the lazy dog\"]\ndone=0\nfor i,(c,t) in enumerate(zip(chunks,typed),1):\n    ok=c==t; done+=len(c) if ok else 0\n    print(f\"区間{i} {'通過' if ok else 'ミスあり'} 進捗{done}文字\")\ntotal=sum(len(c) for c in chunks)\nprint(\"進捗率:\",round(done/total*100),\"%\")"
   },
   {
    "name": "合図が出るまで待つフライング判定",
    "code": "# 「用意…」の間に押すとフライング。合図の後の反応を測ります\nimport random; random.seed(15)\nfor i in range(4):\n    signal=random.randrange(5,12); press=signal+random.choice([-2,1,2,3])\n    if press<signal: print(i+1,\"回目 合図\",signal,\"押した\",press,\"フライング！\")\n    else: print(i+1,\"回目 合図\",signal,\"押した\",press,\"反応\",press-signal,\"ティック\")\nprint(\"フライングは失格になる競技もあります\")\n\nprint(\"合図の後、速く押すほど良い記録です\")"
   },
   {
    "name": "部屋の場所と結びつけて覚える記憶の宮殿",
    "code": "# 覚えたい物を部屋の場所に置くイメージで、順番に思い出します\npalace=[(\"玄関\",\"鍵\"),(\"廊下\",\"傘\"),(\"台所\",\"りんご\"),(\"居間\",\"本\"),(\"寝室\",\"時計\")]\nfor place,item in palace: print(place,\"に\",item,\"を置いた\")\nprint(\"（思い出す）\")\nrecalled=[\"鍵\",\"傘\",\"本\",\"りんご\",\"時計\"]\nfor (place,item),ans in zip(palace,recalled):\n    print(place,\"→\",ans,\"正解\" if ans==item else f\"不正解（正しくは{item}）\")\nprint(\"場所の順路が、そのまま思い出す順番になります\")"
   }
  ]
 },
 "py80": {
  "label": "遊べるゲーム：テキストアクション・冒険",
  "items": [
   {
    "name": "洞窟の分岐で持ち物が結末を変える",
    "code": "# 選んだ道と持ち物で結末が変わる分岐アドベンチャー\nbag=set(); choices=[\"松明を取る\",\"右の道\",\"暗闇を進む\"]\nfor choice in choices:\n    print(\"選択:\",choice)\n    if choice==\"松明を取る\": bag.add(\"松明\"); print(\" 松明を手に入れた\")\n    elif choice==\"右の道\": print(\" 暗い通路に出た\")\n    elif choice==\"暗闇を進む\":\n        print(\" 松明の明かりで宝箱を発見！\" if \"松明\" in bag else \" 真っ暗で引き返した\")\nprint(\"持ち物:\",bag)"
   },
   {
    "name": "攻撃と防御と回復のターン制バトル",
    "code": "# 敵の攻撃を防御で半減し、回復のタイミングを計ります\nimport random; random.seed(3)\nhp,enemy=30,24; potions=1\nfor turn,action in enumerate([\"攻撃\",\"防御\",\"攻撃\",\"回復\",\"攻撃\",\"攻撃\"],1):\n    if action==\"攻撃\":\n        dmg=random.randrange(5,10); enemy-=dmg; print(turn,\"攻撃！\",dmg,\"ダメージ 敵HP\",max(enemy,0))\n    elif action==\"防御\": print(turn,\"防御の構え\")\n    elif potions: potions-=1; hp=min(30,hp+12); print(turn,\"回復薬でHP\",hp)\n    if enemy<=0: print(\"勝利！\"); break\n    dmg=random.randrange(4,9)\n    if action==\"防御\": dmg//=2\n    hp-=dmg; print(\" 敵の反撃\",dmg,\"ダメージ 自分HP\",hp)\n    if hp<=0: print(\"敗北…\"); break"
   },
   {
    "name": "見張りの視線を避けるステルス",
    "code": "# 見張りの向きが変わる隙に進みます。物陰では見つかりません\nguard_dir=[\"右\",\"右\",\"左\",\"左\",\"右\",\"右\"]; pos=0; hiding={2,4}\nfor turn,action in enumerate([\"進む\",\"進む\",\"隠れる\",\"進む\",\"隠れる\",\"進む\"]):\n    if action==\"進む\": pos+=1\n    seen=guard_dir[turn]==\"左\" and pos not in hiding and action==\"進む\"\n    print(f\"ターン{turn} 見張りは{guard_dir[turn]}向き {action} 位置{pos}\",\n          \"見つかった！\" if seen else \"セーフ\")\n    if seen: break\nelse: print(\"出口に到達！\")"
   },
   {
    "name": "罠の配線を手がかりで切る",
    "code": "# メモの手がかりから、正しい順番で線を切ります\nclues=[\"赤は最初ではない\",\"青は緑より後\",\"緑は最初\"]\norder=[\"緑\",\"青\",\"赤\"]\nprint(\"手がかり:\"); [print(\" ・\",c) for c in clues]\nfor i,wire in enumerate(order,1):\n    print(i,\"本目\",wire,\"を切った…\",\"安全\" if wire==[\"緑\",\"青\",\"赤\"][i-1] else \"爆発！\")\nprint(\"罠を解除した！\")\nprint(\"手がかりから順番を決めてから切るのが安全\")"
   },
   {
    "name": "商人と値段を交渉する",
    "code": "# 提示価格と商人の限界価格の間で、交渉が成立するか決まります\nasking=1000; limit=700; offers=[500,650,750]\nfor offer in offers:\n    print(offer,\"円を提示 →\",end=\" \")\n    if offer>=limit:\n        print(\"成立！\",asking-offer,\"円値切れた\"); break\n    asking=max(limit,asking-100); print(\"商人「\",asking,\"円なら」\")\nelse: print(\"交渉決裂\")"
   },
   {
    "name": "なぞなぞの扉を開ける",
    "code": "# ヒントを集めて答えを導きます。間違えるとヒントが増えます\nriddle=\"朝は4本足、昼は2本足、夜は3本足。なあに？\"\nhints=[\"生き物です\",\"足の数が変わるのは成長と老い\",\"杖も数えています\"]\nanswer=\"人間\"; guesses=[\"犬\",\"人間\"]\nprint(riddle)\nfor i,g in enumerate(guesses):\n    print(\"回答:\",g)\n    if g==answer: print(\"正解！ 扉が開いた\"); break\n    print(\"不正解。ヒント:\",hints[i])"
   },
   {
    "name": "材料の組み合わせで薬を調合する",
    "code": "# 材料の性質が合わさって効果が決まります。毒の組み合わせに注意\neffects={\"薬草\":\"回復\",\"毒キノコ\":\"毒\",\"蜂蜜\":\"甘い\",\"火花石\":\"発火\"}\nrecipes=[[\"薬草\",\"蜂蜜\"],[\"毒キノコ\",\"蜂蜜\"],[\"火花石\",\"薬草\"]]\nfor combo in recipes:\n    props=[effects[i] for i in combo]\n    if \"毒\" in props: result=\"毒薬になってしまった\"\n    elif \"発火\" in props: result=\"燃えて失敗\"\n    elif \"回復\" in props: result=\"回復薬が完成！\"\n    else: result=\"ただの甘い水\"\n    print(\"+\".join(combo),\"→\",result)"
   },
   {
    "name": "方角の指示で宝の地図をたどる",
    "code": "# 「北へ3歩、東へ2歩」の指示を座標に変換して宝を探します\nx,y=0,0; treasure=(2,1)\nsteps=[(\"北\",3),(\"東\",2),(\"南\",2)]\ndirs={\"北\":(0,1),\"南\":(0,-1),\"東\":(1,0),\"西\":(-1,0)}\nfor d,n in steps:\n    dx,dy=dirs[d]; x,y=x+dx*n,y+dy*n\n    print(d,\"へ\",n,\"歩 → 現在地\",x,y)\nprint(\"宝を掘り当てた！\" if (x,y)==treasure else \"ここには何もない\")"
   },
   {
    "name": "仲間を説得して加入させる",
    "code": "# 相手の関心に合った言葉を選ぶと好感度が上がります\nfavor=0; topics={\"冒険の話\":3,\"お金の話\":-2,\"故郷の話\":2,\"自慢話\":-1}\nfor topic in[\"冒険の話\",\"故郷の話\",\"自慢話\",\"冒険の話\"]:\n    favor+=topics[topic]\n    print(topic,\"→ 好感度\",favor)\nprint(\"仲間になった！\" if favor>=5 else \"まだ心を開いていない\")\nprint(\"相手の関心に合った話題が効きます\")\nprint(\"好感度5以上で加入\")"
   },
   {
    "name": "天候の中で生き延びるサバイバル",
    "code": "# 体温と食料を管理し、嵐の日は避難所で過ごします\ntemp=100; food=3; weather=[\"晴れ\",\"雨\",\"嵐\",\"晴れ\",\"晴れ\"]\nactions=[\"探索\",\"避難所\",\"避難所\",\"食料探し\",\"探索\"]\nfor day,(w,a) in enumerate(zip(weather,actions),1):\n    if a==\"探索\": temp-=10 if w!=\"晴れ\" else 0; food-=1\n    elif a==\"避難所\": temp=min(100,temp+15)\n    elif a==\"食料探し\": food+=2\n    print(f\"{day}日目 {w} {a} 体温{temp} 食料{food}\")\nprint(\"救助が来るまで生き延びた:\",temp>0 and food>=0)"
   },
   {
    "name": "欲張るか帰るかダンジョン探索",
    "code": "# 深く進むほど宝は増えますが、帰れなくなる危険も上がります\nimport random; random.seed(17)\nloot=0; depth=0\nfor depth in range(1,9):\n    found=random.randrange(10,60); loot+=found\n    danger=depth*10\n    print(f\"地下{depth}階 宝+{found} 累計{loot} 危険度{danger}%\")\n    if depth==5:\n        print(\"ここで帰還を選んだ\"); break\nprint(\"持ち帰った宝:\",loot)"
   },
   {
    "name": "弱点が変わるボス戦",
    "code": "# ボスの構えで弱点属性が変わります。合った属性で大ダメージ\nboss_hp=60; stances=[(\"炎の構え\",\"水\"),(\"氷の構え\",\"炎\"),(\"雷の構え\",\"土\")]\nattacks=[\"水\",\"水\",\"炎\",\"土\"]\nfor i,atk in enumerate(attacks):\n    stance,weak=stances[i%len(stances)]\n    dmg=25 if atk==weak else 6; boss_hp-=dmg\n    print(f\"ボスは{stance}（弱点{weak}） {atk}攻撃で{dmg}ダメージ 残りHP{max(boss_hp,0)}\")\n    if boss_hp<=0: print(\"ボスを倒した！\"); break"
   },
   {
    "name": "部屋の手がかりで暗号を解く脱出",
    "code": "# 部屋の品物から数字を集めて金庫の暗号にします\nroom={\"時計\":\"3時を指している\",\"絵画\":\"鳥が5羽\",\"本棚\":\"本が7冊\",\"花瓶\":\"花が2輪\"}\ncode=\"\"\nfor item,desc in room.items():\n    digit=[ch for ch in desc if ch.isdigit()][0]; code+=digit\n    print(item,\":\",desc,\"→\",digit)\nprint(\"暗号\",code,\"で金庫が開いた:\",code==\"3572\")\nprint(\"品物の数を順に並べるのが鍵でした\")"
   },
   {
    "name": "障害物を跳び越える追跡アクション",
    "code": "# 走りながら障害物に合わせて跳ぶ・しゃがむを選びます\nstamina=100; distance=0\ncourse=[\"柵\",\"低い枝\",\"川\",\"柵\",\"壁\"]\nactions={\"柵\":\"跳ぶ\",\"低い枝\":\"しゃがむ\",\"川\":\"跳ぶ\",\"壁\":\"よじ登る\"}\nfor obstacle in course:\n    action=actions[obstacle]; cost={\"跳ぶ\":15,\"しゃがむ\":5,\"よじ登る\":25}[action]\n    stamina-=cost; distance+=20\n    print(obstacle,\"を\",action,\"で越えた 距離\",distance,\"m 体力\",stamina)\nprint(\"追手から逃げ切った:\",stamina>0)"
   },
   {
    "name": "元素を組み合わせる魔法詠唱",
    "code": "# 二つの元素の組み合わせで魔法が決まります。順番も関係します\nspells={(\"火\",\"風\"):\"炎の渦\",(\"水\",\"雷\"):\"感電波\",(\"土\",\"水\"):\"泥沼\",(\"風\",\"火\"):\"追い風の矢\"}\nfor combo in[(\"火\",\"風\"),(\"風\",\"火\"),(\"水\",\"雷\"),(\"火\",\"水\")]:\n    print(\"+\".join(combo),\"→\",spells.get(combo,\"不発…組み合わせが悪い\"))\nprint(\"組み合わせの総数:\",len(spells))\nfor combo,name in spells.items():\n    print(\"  \",\"+\".join(combo),\"=\",name)\n\nprint(\"順番を変えると別の魔法になることもあります\")"
   },
   {
    "name": "証言の矛盾から犯人を絞る探偵",
    "code": "# 証言と事実を照らし合わせ、嘘をついた人物を特定します\nfacts={\"犯行時刻\":\"21時\",\"凶器\":\"花瓶\"}\nsuspects={\n \"A\":{\"証言\":\"21時は家にいた\",\"アリバイ\":True},\n \"B\":{\"証言\":\"花瓶は見ていない\",\"アリバイ\":False},\n \"C\":{\"証言\":\"21時に現場近くにいた\",\"アリバイ\":True},\n}\nfor name,info in suspects.items():\n    print(name,info[\"証言\"],\"アリバイ\",\"あり\" if info[\"アリバイ\"] else \"なし\")\nculprit=[n for n,i in suspects.items() if not i[\"アリバイ\"]]\nprint(\"アリバイがないのは\",culprit,\"→ 犯人は\",culprit[0])"
   },
   {
    "name": "宇宙船の電力を配分して修理する",
    "code": "# 限られた電力を各システムへ配分し、修理を進めます\npower=100; systems={\"推進\":40,\"生命維持\":30,\"通信\":10,\"修理\":20}\nfor name,use in systems.items():\n    print(name,\"に\",use,\"配分\")\nprint(\"合計\",sum(systems.values()),\"/\",power)\nrepair=0\nfor hour in range(1,5):\n    repair+=systems[\"修理\"]//2\n    print(hour,\"時間後 修理進捗\",min(repair,100),\"%\")\nprint(\"修理完了:\",repair>=100)"
   },
   {
    "name": "火加減と時間で料理を仕上げる冒険",
    "code": "# 食材ごとに最適な焼き時間が違います。焼きすぎに注意\nfoods={\"魚\":(3,\"弱火\"),\"肉\":(5,\"強火\"),\"野菜\":(2,\"弱火\")}\nplan=[(\"魚\",3),(\"肉\",7),(\"野菜\",2)]\nscore=0\nfor food,minutes in plan:\n    best,heat=foods[food]\n    result=\"完璧！\" if minutes==best else \"焼きすぎ\" if minutes>best else \"生焼け\"\n    if minutes==best: score+=1\n    print(food,heat,\"で\",minutes,\"分 →\",result,\"（最適は\",best,\"分）\")\nprint(\"成功:\",score,\"/\",len(plan))"
   },
   {
    "name": "深さと餌で釣れる魚が変わる釣り",
    "code": "# 深さと餌の組み合わせで、かかる魚が決まります\nimport random; random.seed(19)\ntable={(1,\"パン\"):\"小魚\",(2,\"虫\"):\"フナ\",(3,\"虫\"):\"コイ\",(3,\"ルアー\"):\"ブラックバス\"}\ncatch=[]\nfor depth,bait in[(1,\"パン\"),(2,\"虫\"),(3,\"ルアー\"),(2,\"パン\")]:\n    fish=table.get((depth,bait))\n    print(\"深さ\",depth,\"餌\",bait,\"→\",fish or \"何もかからない\")\n    if fish: catch.append(fish)\nprint(\"釣果:\",catch)"
   },
   {
    "name": "掘るほど崩れる危険な採掘",
    "code": "# 深く掘るほど良い鉱石が出ますが、崩落の危険が増えます\nimport random; random.seed(23)\nores=[\"石炭\",\"銅\",\"銀\",\"金\",\"ダイヤ\"]; bag=[]; support=100\nfor depth in range(1,7):\n    ore=ores[min(depth-1,4)] if random.random()<0.7 else \"石\"\n    bag.append(ore); support-=depth*4\n    print(f\"深さ{depth} {ore}を入手 支柱の耐久{support}\")\n    if support<40:\n        print(\"崩れる前に脱出！\"); break\nprint(\"持ち帰った鉱石:\",bag)"
   },
   {
    "name": "風向きを読んで帆船を進める",
    "code": "# 風に対して帆の角度を合わせると速く進みます\nimport math\nwind=90  # 風向き（度）\nfor sail in[0,45,90,135,180]:\n    diff=abs((sail-wind+180)%360-180)\n    speed=round(10*math.sin(math.radians(diff)),1)\n    print(\"帆の角度\",sail,\"度 風との差\",diff,\"度 速度\",speed,\"ノット\")\nprint(\"風に直角が最も速い\")"
   },
   {
    "name": "ピンの感触で鍵を開けるピッキング",
    "code": "# ピンごとに正しい押し込み量があり、感触のヒントで探ります\npins=[3,1,4]; guess=[2,1,4]\nfor i,(pin,g) in enumerate(zip(pins,guess),1):\n    feel=\"カチッと固定！\" if g==pin else \"まだ緩い\" if g<pin else \"押しすぎて引っかかる\"\n    print(i,\"本目 押し込み\",g,\"→\",feel)\nprint(\"鍵が開いた:\",guess==pins)\nprint(\"ピンは全部で\",len(pins),\"本\")\nprint(\"感触の違いを覚えるのがコツ\")"
   },
   {
    "name": "派閥の評判をやりくりする外交",
    "code": "# 一方を喜ばせると他方が怒ります。全派閥の評判を保ちます\nrep={\"商人\":50,\"騎士\":50,\"農民\":50}\ndecisions=[(\"税を下げる\",{\"商人\":10,\"農民\":10,\"騎士\":-5}),\n           (\"軍を増やす\",{\"騎士\":15,\"商人\":-10,\"農民\":-5}),\n           (\"市場を開く\",{\"商人\":10,\"農民\":5,\"騎士\":0})]\nfor name,effects in decisions:\n    for faction,delta in effects.items(): rep[faction]+=delta\n    print(name,\"→\",rep)\nprint(\"全派閥と友好:\",all(v>=50 for v in rep.values()))"
   },
   {
    "name": "同じ一日を繰り返すタイムループ脱出",
    "code": "# ループごとに覚えた情報を使って、出来事の順番を変えます\nknowledge=set()\nfor loop in range(1,5):\n    print(f\"--- {loop}回目の一日 ---\")\n    if \"橋が落ちる時刻\" not in knowledge:\n        print(\"橋が落ちて足止めされた。時刻を覚えた\"); knowledge.add(\"橋が落ちる時刻\")\n    elif \"鍵の場所\" not in knowledge:\n        print(\"早く渡って、鍵の場所を見つけた\"); knowledge.add(\"鍵の場所\")\n    elif \"番人の弱点\" not in knowledge:\n        print(\"鍵で倉庫へ。番人の弱点を知った\"); knowledge.add(\"番人の弱点\")\n    else:\n        print(\"全ての知識を使ってループを抜けた！\"); break\nprint(\"覚えた知識:\",knowledge)"
   },
   {
    "name": "素材を集めて武器を強化するクラフト",
    "code": "# 素材の組み合わせで武器の性能が決まり、強化で伸びます\nmaterials={\"鉄\":10,\"木\":2,\"宝石\":25,\"革\":3}\nweapon=[\"鉄\",\"木\"]; power=sum(materials[m] for m in weapon)\nprint(\"基本の剣 攻撃力\",power)\nfor add in[\"革\",\"宝石\",\"鉄\"]:\n    weapon.append(add); power=sum(materials[m] for m in weapon)\n    print(add,\"を追加 → 攻撃力\",power,\"素材:\",weapon)\nprint(\"最終攻撃力:\",power)"
   }
  ]
 },
 "py81": {
  "label": "遊べるゲーム：育成・経営・レース",
  "items": [
   {
    "name": "ペットの空腹と機嫌を育てる",
    "code": "# 餌と遊びのバランスで成長段階が変わります\nhunger=50; mood=50; exp=0\nfor day,action in enumerate([\"餌\",\"遊ぶ\",\"餌\",\"遊ぶ\",\"遊ぶ\",\"餌\"],1):\n    if action==\"餌\": hunger=max(0,hunger-30); exp+=5\n    else: mood=min(100,mood+25); hunger+=15; exp+=10\n    print(f\"{day}日目 {action} 空腹{hunger} 機嫌{mood} 経験値{exp}\")\nstage=\"幼体\" if exp<30 else \"成長期\" if exp<60 else \"成体\"\nprint(\"成長段階:\",stage)"
   },
   {
    "name": "水と日光で植物を育てる",
    "code": "# 水のやりすぎも不足も成長を止めます。ちょうど良い量を探ります\nheight=1.0; moisture=50\nfor day,water in enumerate([20,0,10,30,0,10,10],1):\n    moisture=max(0,min(100,moisture+water-15))\n    growth=1.2 if 30<=moisture<=70 else 0.2\n    height+=growth\n    print(f\"{day}日目 水やり{water} 土の湿り気{moisture} 高さ{height:.1f}cm\")\nprint(\"花が咲いた！\" if height>=8 else \"まだ成長中\")"
   },
   {
    "name": "値付けで売れ行きが変わるお店経営",
    "code": "# 価格を上げると利益は増えますが売れる数が減ります（損益計算）\ncost=200\nfor price in[250,300,400,500,700]:\n    demand=max(0,120-(price-250)//5)\n    profit=(price-cost)*demand\n    print(f\"価格{price}円 売れる数{demand}個 利益{profit}円\")\nprint(\"利益が最大になる価格を探すのが経営の腕\")\nprint(\"原価は\",cost,\"円。安すぎても高すぎても利益は減ります\")"
   },
   {
    "name": "季節で作物を育てて売る農場経営",
    "code": "# 作物ごとに育つ季節と売値が違います。植える時期を計画します\ncrops={\"トマト\":(\"夏\",300),\"大根\":(\"冬\",150),\"米\":(\"秋\",500)}\nseasons=[\"春\",\"夏\",\"秋\",\"冬\"]; money=1000; planted={}\nfor season in seasons:\n    for name,(grow_season,price) in crops.items():\n        if grow_season==season:\n            planted[name]=price; print(season,name,\"を植えた\")\n    harvest=[n for n in planted if crops[n][0]==season]\n    for name in harvest:\n        money+=planted.pop(name); print(season,name,\"を収穫して売却 資金\",money,\"円\")\nprint(\"最終資金:\",money,\"円\")"
   },
   {
    "name": "客の行列をさばくレストラン経営",
    "code": "# 調理時間と客の待ち時間の限界で、回転率が決まります\nmenu={\"ラーメン\":5,\"定食\":10,\"サラダ\":3}  # 調理分\ncustomers=[(\"ラーメン\",15),(\"定食\",12),(\"サラダ\",10),(\"定食\",8),(\"ラーメン\",20)]\nclock=0; served=0; sales=0\nfor dish,patience in customers:\n    wait=clock; clock+=menu[dish]\n    if wait<=patience:\n        served+=1; sales+=800; print(dish,\"提供 待ち\",wait,\"分 売上累計\",sales,\"円\")\n    else: print(dish,\"待ち\",wait,\"分で客が帰ってしまった\")\nprint(\"提供できた客:\",served,\"/\",len(customers))"
   },
   {
    "name": "動物園の囲いと来園者満足度",
    "code": "# 囲いの広さと餌代のバランスで満足度と収支が変わります\nanimals=[(\"ライオン\",4,3000),(\"ペンギン\",6,1500),(\"パンダ\",2,5000)]\nbudget=20000\nfor name,count,feed in animals:\n    space=count*50; happiness=min(100,space//3)\n    cost=feed*count; budget-=cost\n    print(name,count,\"頭 囲い\",space,\"㎡ 満足度\",happiness,\"餌代\",cost,\"円\")\nvisitors=sum(min(100,c*50//3) for _,c,_ in animals)*10\nprint(\"来園者\",visitors,\"人 入園料収入\",visitors*500,\"円 残り予算\",budget,\"円\")"
   },
   {
    "name": "税金と公共サービスの街づくり予算",
    "code": "# 税率を上げると収入は増えますが人口が減ります（収支シミュレーション）\npopulation=10000\nfor tax_rate in[5,10,15,20,30]:\n    income=population*tax_rate*100\n    pop_change=200-tax_rate*15\n    print(f\"税率{tax_rate}% 税収{income}円 人口変化{pop_change:+d}人\")\nprint(\"税収と人口のバランスが大事\")\nprint(\"人口は\",population,\"人\")\nprint(\"公共サービスに回す分も考えます\")"
   },
   {
    "name": "工場ラインのボトルネック探し",
    "code": "# 一番遅い工程が全体の生産量を決めます。改善投資の効果を計算\nstations={\"切断\":60,\"組立\":25,\"検査\":40,\"梱包\":50}  # 個/時\nbottleneck=min(stations,key=stations.get)\nprint(\"各工程の能力:\",stations)\nprint(\"ボトルネックは\",bottleneck,\"で、生産量は時\",stations[bottleneck],\"個\")\nstations[bottleneck]+=20\nprint(bottleneck,\"を強化 → 生産量は時\",min(stations.values()),\"個に増加\")\nprint(\"一番遅い工程を改善するのが近道\")"
   },
   {
    "name": "配送ルートと燃料費の計画",
    "code": "# 距離と燃費から燃料費を計算し、回る順番で総距離が変わります\nstops={\"A\":(0,0),\"B\":(3,4),\"C\":(6,1),\"D\":(2,7)}\ndef route_distance(order):\n    total=0\n    for a,b in zip(order,order[1:]):\n        (x1,y1),(x2,y2)=stops[a],stops[b]\n        total+=((x1-x2)**2+(y1-y2)**2)**0.5\n    return total\nfor order in[[\"A\",\"B\",\"C\",\"D\"],[\"A\",\"C\",\"B\",\"D\"],[\"A\",\"D\",\"B\",\"C\"]]:\n    d=route_distance(order); fuel=d/10*170  # 燃費10km/L、ガソリン170円/L\n    print(\"順路\",\"→\".join(order),\"距離\",round(d,1),\"km 燃料費\",round(fuel),\"円\")"
   },
   {
    "name": "馬の体力を配分する競馬レース",
    "code": "# 前半に飛ばすと後半に失速します。ペース配分が勝敗を決めます\ndef race(pace):\n    stamina=100; pos=0\n    for section in range(4):\n        speed=pace[section] if stamina>20 else pace[section]//2\n        stamina-=pace[section]; pos+=speed\n        print(f\" 区間{section+1} 速度{speed} 位置{pos} 残り体力{stamina}\")\n    return pos\nprint(\"逃げ作戦:\"); front=race([35,30,25,20])\nprint(\"追い込み作戦:\"); back=race([20,25,30,35])\nprint(\"勝者:\",\"逃げ\" if front>back else \"追い込み\" if back>front else \"同着\")"
   },
   {
    "name": "タイヤ交換のタイミングを競うカーレース",
    "code": "# ピットインで時間を失いますが、新しいタイヤで速くなります\ndef race(pit_lap):\n    total=0; tire=100\n    for lap in range(1,11):\n        if lap==pit_lap: total+=25; tire=100; print(\" ラップ\",lap,\"ピットイン +25秒\")\n        lap_time=90+(100-tire)//5; total+=lap_time; tire-=12\n    return total\nfor pit in[4,6,8,99]:\n    label=f\"{pit}周目に交換\" if pit<99 else \"無交換\"\n    print(label,\"合計タイム\",race(pit),\"秒\")"
   },
   {
    "name": "風上へ進むヨットレースのタッキング",
    "code": "# 風に真っ向かっては進めないので、ジグザグに進みます\nimport math\ntarget=100; x=y=0; tack=1\nfor leg in range(6):\n    angle=45*tack\n    x+=20*math.cos(math.radians(angle)); y+=20*math.sin(math.radians(angle))\n    print(f\"レグ{leg+1} 進路{angle}度 位置({x:.0f},{y:.0f})\")\n    tack*=-1\n    if x>=target: print(\"ゴール！\"); break\nprint(\"風上方向へ\",round(x),\"m進んだ\")"
   },
   {
    "name": "風よけで体力を温存する自転車レース",
    "code": "# 前の選手の後ろでは空気抵抗が減り、体力を温存できます\nstamina=100; pos=0\nfor km,position in enumerate([\"先頭\",\"後ろ\",\"後ろ\",\"先頭\",\"後ろ\",\"スプリント\"],1):\n    cost={\"先頭\":20,\"後ろ\":8,\"スプリント\":30}[position]\n    speed={\"先頭\":40,\"後ろ\":40,\"スプリント\":55}[position]\n    stamina-=cost; pos+=speed\n    print(f\"{km}km地点 {position} 速度{speed} 体力{stamina}\")\nprint(\"ゴール時の残り体力:\",stamina)"
   },
   {
    "name": "ペースと給水を計算するマラソン",
    "code": "# 目標タイムから1kmあたりのペースを逆算します（実用計算）\ngoal_minutes=240; distance=42.195\npace=goal_minutes/distance\nprint(f\"目標{goal_minutes}分 フルマラソン{distance}km\")\nprint(f\"必要なペース: 1kmあたり{int(pace)}分{int((pace%1)*60)}秒\")\nfor km in[10,20,30,40]:\n    t=pace*km; print(f\"{km}km通過予定 {int(t//60)}時間{int(t%60)}分 給水{km//5*200}ml目安\")\nprint(\"ゴール予定はスタートから\",goal_minutes,\"分後\")"
   },
   {
    "name": "ロボットを鍛えてリーグ戦に挑む",
    "code": "# 訓練で能力が上がりますが、疲労がたまると効率が落ちます\npower=10; speed=10; fatigue=0\nfor day,training in enumerate([\"力\",\"速さ\",\"力\",\"休む\",\"速さ\",\"力\"],1):\n    if training==\"休む\": fatigue=max(0,fatigue-40); print(day,\"日目 休養 疲労\",fatigue); continue\n    gain=max(1,5-fatigue//20); fatigue+=25\n    if training==\"力\": power+=gain\n    else: speed+=gain\n    print(f\"{day}日目 {training}訓練 +{gain} 力{power} 速さ{speed} 疲労{fatigue}\")\nprint(\"総合力:\",power+speed)"
   },
   {
    "name": "アイドルの練習日程とファン数",
    "code": "# 練習・ライブ・休養の配分でファンと疲労が変わります\nfans=100; fatigue=0; skill=10\nfor day,action in enumerate([\"練習\",\"ライブ\",\"練習\",\"休養\",\"ライブ\",\"ライブ\"],1):\n    if action==\"練習\": skill+=3; fatigue+=20\n    elif action==\"ライブ\":\n        gain=skill*2-max(0,fatigue-50); fans+=gain; fatigue+=30\n        print(day,\"日目 ライブ ファン+\",gain)\n        continue\n    else: fatigue=max(0,fatigue-50)\n    print(day,\"日目\",action,\"技能\",skill,\"疲労\",fatigue,\"ファン\",fans)\nprint(\"最終ファン数:\",fans)"
   },
   {
    "name": "パンの発酵と焼成の段取り経営",
    "code": "# 発酵時間とオーブンの空きを考えて、焼き上がりをそろえます\nbatches=[(\"食パン\",60,30),(\"クロワッサン\",90,20),(\"バゲット\",45,25)]\noven_free=0\nfor name,proof,bake in batches:\n    start=max(proof,oven_free); finish=start+bake; oven_free=finish\n    print(f\"{name} 発酵{proof}分 焼成開始{start}分 焼き上がり{finish}分\")\nprint(\"全て焼き上がるのは\",oven_free,\"分後\")\nprint(\"オーブンは1台だけなので順番が大事\")"
   },
   {
    "name": "水槽の水質を保って魚を育てる",
    "code": "# 餌の量で水の汚れが変わり、換水でリセットされます\nammonia=0; fish=5\nfor day,feed in enumerate([2,3,2,5,2,1,2],1):\n    ammonia+=feed*2\n    if ammonia>15:\n        print(day,\"日目 水が汚れたので半分換水\"); ammonia//=2\n    health=100-ammonia*3\n    print(f\"{day}日目 餌{feed} アンモニア{ammonia} 魚の健康{health}\")\nprint(\"魚の数:\",fish,\"健康を保てた:\",ammonia<=15)"
   },
   {
    "name": "部員の練習で大会を目指す部活育成",
    "code": "# 部員ごとに得意分野が違い、練習で伸び方が変わります\nmembers={\"A\":(\"走力\",50),\"B\":(\"技術\",45),\"C\":(\"体力\",55)}\nfor name,(skill,level) in members.items():\n    gain=8 if skill==\"走力\" else 5\n    members[name]=(skill,level+gain)\n    print(name,skill,level,\"→\",level+gain)\ntotal=sum(v[1] for v in members.values())\nprint(\"チーム総合力:\",total,\"大会出場ライン150を突破:\",total>=150)"
   },
   {
    "name": "客室の清掃と予約を回すホテル経営",
    "code": "# 清掃が終わった部屋から客を入れます。回転率で売上が決まります\nrooms=5; cleaning=[30,45,20,60,35]  # 清掃分\nguests=[(\"9時\",8000),(\"10時\",9000),(\"11時\",7000),(\"12時\",10000),(\"13時\",8500)]\nready=sorted(cleaning); sales=0\nfor i,(time,price) in enumerate(guests):\n    if i<rooms:\n        sales+=price; print(time,\"の客を\",ready[i],\"分で清掃完了の部屋へ 売上累計\",sales,\"円\")\nprint(\"稼働率:\",rooms,\"/\",rooms,\"売上:\",sales,\"円\")"
   },
   {
    "name": "酸素と食料と電力の宇宙コロニー経営",
    "code": "# 3つの資源の収支が全てプラスでないと維持できません\nresources={\"酸素\":(120,100),\"食料\":(80,90),\"電力\":(200,150)}  # 生産, 消費\nfor name,(produce,consume) in resources.items():\n    balance=produce-consume\n    print(name,\"生産\",produce,\"消費\",consume,\"収支\",f\"{balance:+d}\",\n          \"不足！\" if balance<0 else \"OK\")\nshort=[n for n,(p,c) in resources.items() if p<c]\nprint(\"増産が必要な資源:\",short)"
   },
   {
    "name": "ミツバチの巣箱と蜂蜜の収穫",
    "code": "# 花の季節に蜂蜜がたまり、冬は蜂の食料として残す必要があります\nhoney=0; bees=10000\nfor season in[\"春\",\"夏\",\"秋\",\"冬\"]:\n    if season in(\"春\",\"夏\"): honey+=30; bees+=2000; print(season,\"花が咲いて蜂蜜+30kg 蜂\",bees,\"匹\")\n    elif season==\"秋\":\n        harvest=max(0,honey-20); honey-=harvest\n        print(season,\"蜂蜜を\",harvest,\"kg収穫（冬用に20kg残す）\")\n    else:\n        honey-=15; print(season,\"蜂が蜂蜜を15kg消費 残り\",honey,\"kg\")\nprint(\"越冬成功:\",honey>=0)"
   },
   {
    "name": "犬のアジリティ訓練と信頼度",
    "code": "# 成功体験で信頼が上がり、難しい障害も越えられるようになります\ntrust=30; obstacles=[(\"ハードル\",20),(\"トンネル\",40),(\"シーソー\",60),(\"スラローム\",80)]\nfor name,difficulty in obstacles:\n    if trust>=difficulty:\n        trust+=15; print(name,\"成功！ 信頼度\",trust)\n    else:\n        print(name,f\"はまだ難しい（必要{difficulty} 現在{trust}）→ 練習で信頼+10\"); trust+=10\nprint(\"最終信頼度:\",trust)"
   },
   {
    "name": "アイテムで順位が入れ替わるカートレース",
    "code": "# 順位が低いほど強いアイテムが出て、逆転が起きます\nimport random; random.seed(29)\nracers=[\"あなた\",\"ライバルA\",\"ライバルB\",\"ライバルC\"]; pos={r:0 for r in racers}\nfor lap in range(1,5):\n    order=sorted(racers,key=lambda r:-pos[r])\n    for rank,r in enumerate(order):\n        speed=random.randrange(8,13)\n        if rank==3: speed+=6; print(f\" 周{lap} 最下位{r}がキノコで加速！\")\n        pos[r]+=speed\n    print(f\"{lap}周目 順位:\",sorted(racers,key=lambda r:-pos[r]),pos)\nprint(\"優勝:\",max(pos,key=pos.get))"
   },
   {
    "name": "航空路線の便数と整備計画",
    "code": "# 機体の整備間隔を守りながら、需要に合わせて便数を決めます\nroutes={\"東京-大阪\":(1200,200),\"東京-札幌\":(900,180),\"東京-福岡\":(700,160)}\nplanes=4; hours_per_plane=10\nfor route,(demand,seats) in routes.items():\n    flights=-(-demand//seats)  # 切り上げ\n    print(route,\"需要\",demand,\"人 座席\",seats,\"→ 必要便数\",flights,\"便\")\ntotal_flights=sum(-(-d//s) for d,s in routes.values())\nprint(\"総便数\",total_flights,\"機体\",planes,\"機で1機あたり\",round(total_flights/planes,1),\"便\")"
   }
  ]
 },
 "py82": {
  "label": "遊べるゲーム：ドット絵",
  "items": [
   {
    "name": "ドット絵スネークが餌を食べて伸びる",
    "code": "# movesを変えると自分で操作できます。今は自動デモです\nsnake=[(2,2),(2,1),(2,0)]; food=(2,6); moves=\"RRRRDL\"\nfor m in moves:\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]\n    head=(snake[0][0]+dy,snake[0][1]+dx); snake.insert(0,head)\n    if head==food: print(\"餌を食べた！ 長さ\",len(snake))\n    else: snake.pop()\n    for y in range(6):\n        print(\"\".join(\"🟩\" if (y,x) in snake else \"🍎\" if (y,x)==food else \"⬜\" for x in range(9)))\n    print(\"---\")"
   },
   {
    "name": "ドット絵ブロック崩しでボールを跳ね返す",
    "code": "# paddle_xを変えるとバーの位置が変わります\nblocks={(0,x) for x in range(10)}|{(1,x) for x in range(0,10,2)}\nball=[4,2]; vel=[-1,1]; paddle_x=4\nfor turn in range(14):\n    ball[0]+=vel[0]; ball[1]+=vel[1]\n    if ball[1] in (0,9): vel[1]*=-1\n    if ball[0]==0: vel[0]=1\n    if tuple(ball) in blocks:\n        blocks.remove(tuple(ball)); vel[0]*=-1; print(turn,\"ブロック破壊！ 残り\",len(blocks))\n    if ball[0]==5 and abs(ball[1]-paddle_x)<=1: vel[0]=-1; print(turn,\"バーで跳ね返した\")\n    for y in range(7):\n        row=\"\"\n        for x in range(10):\n            row += \"🟥\" if (y,x) in blocks else \"⚪\" if [y,x]==ball else \"🟦\" if y==6 and abs(x-paddle_x)<=1 else \"⬜\"\n        print(row)\n    print(\"---\")\nprint(\"残りブロック\",len(blocks))"
   },
   {
    "name": "ドット絵インベーダーを撃ち落とす",
    "code": "# shotsの列を変えると狙う場所が変わります\nenemies={(0,x) for x in range(1,9,2)}|{(1,x) for x in range(2,9,2)}\nshots=[1,4,5,3,7,6,2,8]\nfor col in shots:\n    hit=[p for p in enemies if p[1]==col]\n    if hit:\n        target=max(hit); enemies.remove(target); print(col,\"列：命中！ 残り\",len(enemies))\n    else: print(col,\"列：外れ\")\n    for y in range(5):\n        print(\"\".join(\"👾\" if (y,x) in enemies else \"🚀\" if y==4 and x==col else \"⬜\" for x in range(10)))\n    print(\"---\")\nprint(\"撃破数\",8-len(enemies))"
   },
   {
    "name": "ドット絵落ちものパズルでラインを消す",
    "code": "# piecesの列を変えると落とす場所が変わります\nboard=[list(\"⬜\"*6) for _ in range(6)]; pieces=[0,1,2,3,4,5,2,2]\nfor col in pieces:\n    y=5\n    while y>=0 and board[y][col]!=\"⬜\": y-=1\n    if y>=0: board[y][col]=\"🟨\"\n    full=[r for r in board if \"⬜\" not in r]\n    if full:\n        board=[list(\"⬜\"*6)]+[r for r in board if \"⬜\" in r]; print(\"1ライン消えた！\")\n    for row in board: print(\"\".join(row))\n    print(\"---\")"
   },
   {
    "name": "ドット絵フラッピーで柱の隙間を抜ける",
    "code": "# flapsは羽ばたくタイミングです\nbird_y=3; velocity=0; flaps={0,3,5,8,10}\nfor x in range(13):\n    velocity = -1 if x in flaps else min(velocity+1,1)\n    bird_y=max(0,min(6,bird_y+velocity))\n    gap=2+(x//4)\n    for y in range(7):\n        print(\"\".join(\"🐤\" if (y,col)==(bird_y,x) else \"🟩\" if col in (4,8,12) and abs(y-gap)>1 else \"⬜\" for col in range(14)))\n    print(x,\"進んだ 高さ\",bird_y,\"---\")\nprint(\"ゴールまで飛べた！\")"
   },
   {
    "name": "ドット絵レースで障害物をよける",
    "code": "# lanesは車線変更の記録です\ncar_lane=1; lanes=[1,0,0,2,2,1,1,0]\nobstacles={2:1,4:0,6:2,7:1}\nscore=0\nfor step,lane in enumerate(lanes):\n    car_lane=lane\n    if obstacles.get(step)==car_lane: print(step,\"障害物に接触！\")\n    else: score+=10; print(step,\"回避成功 +10\")\n    for y in range(3):\n        print(\"\".join(\"🚗\" if (y,x)==(car_lane,step) else \"🪨\" if obstacles.get(x)==y else \"⬜\" for x in range(8)))\n    print(\"---\")\nprint(\"スコア\",score)"
   },
   {
    "name": "ドット絵爆弾で壁を壊して進む",
    "code": "# 爆風は十字に広がります\ngrid=[list(r) for r in [\"⬜⬜🟫⬜⬜\",\"⬜🟫🟫⬜🟫\",\"⬜⬜🟫⬜⬜\",\"🟫⬜⬜🟫⬜\"]]\nbomb=(1,1)\nfor row in grid: print(\"\".join(row))\nprint(\"💣 爆発！\")\nfor dy,dx in [(0,0),(1,0),(-1,0),(0,1),(0,-1)]:\n    y,x=bomb[0]+dy,bomb[1]+dx\n    if 0<=y<4 and 0<=x<5 and grid[y][x]==\"🟫\": grid[y][x]=\"⬜\"\ngrid[bomb[0]][bomb[1]]=\"💥\"\nfor row in grid: print(\"\".join(row))\nprint(\"壊れた壁の先へ進めるようになった\")"
   },
   {
    "name": "ドット絵釣りで魚の影を狙う",
    "code": "# cast_xを変えると投げる場所が変わります\nfish={2:\"🐟\",5:\"🐠\",8:\"🦑\"}\nfor cast_x in [1,5,8,3]:\n    print(\"🎣\",cast_x,\"へ投げた\")\n    for x in range(10): print(fish.get(x,\"🌊\"),end=\"\")\n    print()\n    print(\"釣れた！\" if cast_x in fish else \"魚はいなかった\")\nprint(\"釣果\",sum(1 for x in [1,5,8,3] if x in fish),\"匹\")"
   },
   {
    "name": "ドット絵掘削で宝石を集める",
    "code": "# movesで掘る方向を変えられます\ngrid=[list(\"🟫🟫💎🟫🟫\"),list(\"🟫🪨🟫🟫💎\"),list(\"💎🟫🟫🪨🟫\")]\ny,x=0,0; gems=0\nfor m in \"RRDDLL\":\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]; y+=dy; x+=dx\n    if grid[y][x]==\"💎\": gems+=1; print(\"宝石発見！\",gems,\"個\")\n    grid[y][x]=\"⛏️\"\n    for row in grid: print(\"\".join(row))\n    print(\"---\")\nprint(\"集めた宝石\",gems)"
   },
   {
    "name": "ドット絵射的で動く的を当てる",
    "code": "# aimは狙った位置、的は毎回右へ動きます\ntarget=0; hits=0\nfor aim in [0,3,5,8,9]:\n    print(\"\".join(\"🎯\" if x==target else \"⬜\" for x in range(10)),\"狙い\",aim)\n    if aim==target: hits+=1; print(\"命中！\")\n    else: print(\"外れ\")\n    target=(target+3)%10\nprint(\"命中数\",hits,\"/ 5\")"
   },
   {
    "name": "ドット絵ジャンプで足場を渡る",
    "code": "# jumpsは跳ぶタイミングです\nplatforms={0:4,1:4,3:3,4:3,6:2,7:2,9:1,10:1}\ny=4; x=0\nfor step in range(11):\n    if step in platforms: y=platforms[step]\n    else: y-=1\n    for row in range(6):\n        print(\"\".join(\"🦊\" if (row,col)==(y,step) else \"🟩\" if platforms.get(col)==row else \"⬜\" for col in range(11)))\n    print(step,\"地点 高さ\",y,\"---\")\nprint(\"向こう岸に到着！\")"
   },
   {
    "name": "ドット絵お化けから逃げる迷路",
    "code": "# movesを変えると逃げ方が変わります\nplayer=[1,1]; ghost=[3,7]\nmaze=[\"#########\",\"#.......#\",\"#.##.##.#\",\"#.......#\",\"#########\"]\nfor m in \"RRDDRRUU\":\n    dy,dx={\"U\":(-1,0),\"D\":(1,0),\"L\":(0,-1),\"R\":(0,1)}[m]\n    if maze[player[0]+dy][player[1]+dx]!=\"#\": player=[player[0]+dy,player[1]+dx]\n    # お化けはプレイヤーへ近づく\n    if ghost[0]<player[0]: ghost[0]+=1\n    elif ghost[0]>player[0]: ghost[0]-=1\n    elif ghost[1]<player[1]: ghost[1]+=1\n    elif ghost[1]>player[1]: ghost[1]-=1\n    for y,row in enumerate(maze):\n        print(\"\".join(\"🧑\" if [y,x]==player else \"👻\" if [y,x]==ghost else \"🟦\" if ch==\"#\" else \"⬜\" for x,ch in enumerate(row)))\n    print(\"距離\",abs(player[0]-ghost[0])+abs(player[1]-ghost[1]),\"---\")\nprint(\"逃げ切った！\" if player!=ghost else \"捕まった！\")"
   }
  ]
 },
 "py83": {
  "label": "リスト・辞書・構文の参考例",
  "items": [
   {
    "name": "insertでリストの途中へ差し込む",
    "code": "# insert(位置, 値) は、指定した位置へ値を差し込みます\n# append と違い、末尾ではなく途中へ入れられます\nstation_stops = [\"港町\", \"丘の上\", \"終点\"]\nstation_stops.insert(1, \"市場前\")\nprint(station_stops)\nstation_stops.insert(0, \"出発駅\")\nprint(station_stops)\nprint(\"停車駅は\", len(station_stops), \"か所です\")"
   },
   {
    "name": "popで位置を指定して取り出す",
    "code": "# pop(位置) は、取り出した値を返しながらリストから消します\n# 位置を省略すると末尾を取り出します\nwaiting_cards = [\"青\", \"赤\", \"緑\", \"黄\"]\npicked = waiting_cards.pop(1)\nprint(\"取り出したカード:\", picked)\nprint(\"残り:\", waiting_cards)\nlast = waiting_cards.pop()\nprint(\"末尾から取り出したカード:\", last)\nprint(\"残り:\", waiting_cards)"
   },
   {
    "name": "clearでリストを空にする",
    "code": "# clear() はリストの中身をすべて消します\n# 変数そのものは残るので、また入れ直せます\nbasket = [\"卵\", \"牛乳\", \"パン\"]\nprint(\"買い物かご:\", basket)\nbasket.clear()\nprint(\"精算後:\", basket)\nbasket.append(\"りんごジュース\")\nprint(\"次の買い物:\", basket)"
   },
   {
    "name": "dictのpopでキー指定して取り出す",
    "code": "# 辞書の pop(キー, 既定値) は、値を取り出しながら項目を消します\n# キーが無くても既定値があればエラーになりません\nlocker = {\"A-3\": \"傘\", \"B-7\": \"帽子\", \"C-1\": \"手袋\"}\ntaken = locker.pop(\"B-7\", \"預かりなし\")\nprint(\"受け取った物:\", taken)\nprint(\"残りのロッカー:\", locker)\nmissing = locker.pop(\"Z-9\", \"預かりなし\")\nprint(\"無い番号の結果:\", missing)"
   },
   {
    "name": "popitemで最後に入れた項目を取り出す",
    "code": "# popitem() は、最後に追加したキーと値の組を取り出します\n# キーを指定できない代わりに、後入れ先出しの順になります\nnotice_board = {\"月曜\": \"体操\", \"火曜\": \"合唱\"}\nnotice_board[\"水曜\"] = \"工作\"\nnotice_board[\"木曜\"] = \"園芸\"\nday, activity = notice_board.popitem()\nprint(\"取り出した掲示:\", day, activity)\nprint(\"残りの掲示:\", notice_board)"
   },
   {
    "name": "setdefaultで無ければ入れて有れば読む",
    "code": "# setdefault(キー, 既定値) は、キーが無いときだけ値を入れます\n# 有るときは今の値をそのまま返します\nroom_temp = {\"工作室\": 21}\nfirst = room_temp.setdefault(\"音楽室\", 23)\nsecond = room_temp.setdefault(\"音楽室\", 99)\nprint(\"最初に入れた値:\", first)\nprint(\"二回目の戻り値:\", second)\nprint(\"記録:\", room_temp)\n# グループ分けでもよく使います\ngroups = {}\nfor name, club in [(\"ミオ\", \"陶芸\"), (\"リオ\", \"写真\"), (\"ソラ\", \"陶芸\")]:\n    groups.setdefault(club, []).append(name)\nprint(groups)"
   },
   {
    "name": "passで何もしないことを明示する",
    "code": "# pass は「ここでは意図的に何もしない」という印です\n# ブロックを空にするとエラーになる場所で使います\ndef prepare_stage():\n    pass  # 後で実装する予定の場所\n\nprepare_stage()\nfor weather in [\"晴れ\", \"雨\", \"曇り\"]:\n    if weather == \"雨\":\n        pass  # 雨の日は通常どおり開場するので何もしない\n    else:\n        print(weather, \"の日は屋外席も使えます\")\nprint(\"準備が終わりました\")"
   },
   {
    "name": "match-caseで値ごとに分ける",
    "code": "# match-case は、値のパターンごとに処理を分ける書き方です\n# case _ は、どれにも合わなかったときの受け皿です\ndef ticket_message(kind):\n    match kind:\n        case \"大人\" | \"学生\":\n            return \"通常の入場口へどうぞ\"\n        case \"子ども\":\n            return \"保護者と一緒にどうぞ\"\n        case \"団体\":\n            return \"受付で人数を教えてください\"\n        case _:\n            return \"券の種類を確認してください\"\n\nfor kind in [\"大人\", \"子ども\", \"団体\", \"招待\"]:\n    print(kind, \"->\", ticket_message(kind))\n\n# リストの形でも分けられます\ndef describe_point(point):\n    match point:\n        case [0, 0]:\n            return \"原点です\"\n        case [x, 0]:\n            return f\"x軸の上です（x={x}）\"\n        case [x, y]:\n            return f\"座標は ({x}, {y}) です\"\n\nprint(describe_point([0, 0]))\nprint(describe_point([5, 0]))\nprint(describe_point([3, 4]))"
   },
   {
    "name": "for-elseとwhile-elseで見つからなかったとき",
    "code": "# 繰り返しの else は、break せずに終わったときだけ実行されます\n# 「探したが見つからなかった」場合の処理に便利です\nshelf = [\"地図\", \"辞典\", \"図鑑\"]\nfor item in shelf:\n    if item == \"小説\":\n        print(\"小説が見つかりました\")\n        break\nelse:\n    print(\"この棚に小説はありませんでした\")\n\ncount = 0\nwhile count < 3:\n    count += 1\n    print(count, \"回目を確認しました\")\nelse:\n    print(\"途中で止めずに最後まで確認しました\")"
   },
   {
    "name": "zip_longestとstrictで長さの違いを扱う",
    "code": "# zip は短い方に合わせて止まります\n# zip_longest は長い方に合わせ、足りない所を埋め値にします\nfrom itertools import zip_longest\n\nnames = [\"ミオ\", \"リオ\", \"ソラ\", \"ハル\"]\nseats = [12, 7, 20]\nprint(\"zip:\", list(zip(names, seats)))\nprint(\"zip_longest:\", list(zip_longest(names, seats, fillvalue=\"未定\")))\n\n# strict=True は、長さが違うとエラーで知らせてくれます\ntry:\n    list(zip(names, seats, strict=True))\nexcept ValueError:\n    print(\"strict: 長さが違うのでエラーになりました\")\nprint(\"長さが同じ場合:\", list(zip(names, [1, 2, 3, 4], strict=True)))"
   },
   {
    "name": "型ヒントで引数と戻り値を明示する",
    "code": "# 型ヒントは「どんな型を想定しているか」の注記です\n# 実行時の動きは変わりませんが、読む人への案内になります\ndef delivery_fee(distance_km: float, urgent: bool = False) -> int:\n    fee = 300 + int(distance_km * 40)\n    return fee + 500 if urgent else fee\n\ndef label(name: str, count: int | None = None) -> str:\n    if count is None:\n        return name\n    return f\"{name} × {count}\"\n\nprint(delivery_fee(2.5))\nprint(delivery_fee(2.5, urgent=True))\nprint(label(\"焼き菓子\"))\nprint(label(\"焼き菓子\", 6))\nprint(\"型ヒントの記録:\", delivery_fee.__annotations__)"
   },
   {
    "name": "overloadとisinstanceとAnyで型ごとに分ける",
    "code": "# @overload は「引数の型ごとに、戻り値の型はこうなる」という宣言です\n# 実際の処理は、最後の本体の関数が担当します\nfrom typing import overload, Any\n\n@overload\ndef measure(value: str) -> int: ...\n@overload\ndef measure(value: list) -> int: ...\n@overload\ndef measure(value: Any) -> None: ...\ndef measure(value):\n    if isinstance(value, str):\n        return len(value)\n    if isinstance(value, list):\n        return sum(value)\n    return None\n\nprint(\"文字列の長さ:\", measure(\"あかり\"))\nprint(\"リストの合計:\", measure([10, 20, 30]))\nprint(\"それ以外:\", measure(3.5))"
   }
  ]
 },
 "py84": {
  "label": "組み込み関数の参考例",
  "items": [
   {
    "name": "asciiで非ASCII文字をエスケープ表示する",
    "code": "# ascii() は、ASCIIでない文字を \\u 形式に置き換えて表示します\nword = \"星空\"\nprint(\"そのまま:\", word)\nprint(\"ascii:\", ascii(word))\nprint(\"repr:\", repr(word))"
   },
   {
    "name": "bytearrayとmemoryviewでバイト列を書き換える",
    "code": "# bytes は書き換えられませんが、bytearray は書き換えられます\n# memoryview は、コピーせずに一部だけをのぞく窓です\ndata = bytearray(b\"hello\")\ndata[0] = ord(\"H\")\nprint(data)\nprint(bytes(data))\nwindow = memoryview(data)[1:4]\nprint(\"窓から見た部分:\", bytes(window))\nwindow[0] = ord(\"A\")\nprint(\"窓越しに書き換えた結果:\", bytes(data))"
   },
   {
    "name": "callableとfilterで呼べるものだけ残す",
    "code": "# callable() は「呼び出せるかどうか」を調べます\n# filter() は、条件に合うものだけを残します\ndef greet():\n    return \"こんにちは\"\n\nitems = [greet, 42, \"文字\", len]\nprint([callable(item) for item in items])\nnumbers = [3, 8, 5, 12, 7]\nprint(\"偶数だけ:\", list(filter(lambda n: n % 2 == 0, numbers)))"
   },
   {
    "name": "classmethodとstaticmethodで作り方を分ける",
    "code": "# @classmethod はクラス自体を受け取り、別の作り方を用意できます\n# @staticmethod は、クラスに置くただの便利関数です\nclass Ticket:\n    def __init__(self, kind, price):\n        self.kind = kind\n        self.price = price\n\n    @classmethod\n    def child(cls):\n        return cls(\"子ども\", 400)\n\n    @staticmethod\n    def tax_included(price):\n        return int(price * 1.1)\n\nticket = Ticket.child()\nprint(ticket.kind, ticket.price, \"円\")\nprint(\"税込み:\", Ticket.tax_included(ticket.price), \"円\")"
   },
   {
    "name": "compileとevalとexecを自分の式だけで使う",
    "code": "# compile() はコードを先に翻訳し、eval() は式を、exec() は文を実行します\n# 外から来た文字列に使うと危険なので、自分の決まった式だけに使います\nformula = compile(\"price * count\", \"<式>\", \"eval\")\nprint(\"計算結果:\", eval(formula, {}, {\"price\": 250, \"count\": 4}))\nprogram = compile(\"total = 120 + 80\", \"<文>\", \"exec\")\nbox = {}\nexec(program, {}, box)\nprint(\"execの結果:\", box[\"total\"])"
   },
   {
    "name": "getattrとsetattrとhasattrとdelattrで属性を扱う",
    "code": "# 属性の名前が文字列で決まる場面で使います\nclass Plant:\n    pass\n\nplant = Plant()\nsetattr(plant, \"name\", \"ひまわり\")\nsetattr(plant, \"height_cm\", 85)\nprint(\"名前:\", getattr(plant, \"name\"))\nprint(\"色はある？\", hasattr(plant, \"color\"))\nprint(\"無いときの既定値:\", getattr(plant, \"color\", \"未記録\"))\ndelattr(plant, \"height_cm\")\nprint(\"高さはある？\", hasattr(plant, \"height_cm\"))"
   },
   {
    "name": "dirとvarsとglobalsとlocalsで中身を調べる",
    "code": "# dir() は使える名前の一覧、vars() はオブジェクトの中身です\n# globals() と locals() は、それぞれの場所の変数表です\nclass Memo:\n    def __init__(self):\n        self.title = \"買い物\"\n        self.done = False\n\nmemo = Memo()\nprint(\"中身:\", vars(memo))\nprint(\"使える名前の一部:\", [name for name in dir(memo) if not name.startswith(\"_\")])\nshop_name = \"あかり商店\"\nprint(\"globalsにある？\", \"shop_name\" in globals())\n\ndef show_local():\n    secret_count = 3\n    print(\"locals:\", locals())\n\nshow_local()"
   },
   {
    "name": "hashとobjectで同一性を見る",
    "code": "# hash() は、辞書や集合で使うための目印の数です\n# object() は、何も持たない一番素のオブジェクトです\nprint(\"文字列のハッシュ:\", hash(\"あかり\") % 1000)\nmarker = object()\nother = object()\nprint(\"同じもの？\", marker is other)\nbox = {marker: \"目印の場所\"}\nprint(box[marker])"
   },
   {
    "name": "issubclassとsliceで型と範囲を表す",
    "code": "# issubclass() は「子クラスかどうか」を調べます\n# slice() は、[開始:終了] の範囲を値として持ち運べます\nclass Vehicle:\n    pass\n\nclass Bicycle(Vehicle):\n    pass\n\nprint(\"BicycleはVehicleの子？\", issubclass(Bicycle, Vehicle))\nprint(\"VehicleはBicycleの子？\", issubclass(Vehicle, Bicycle))\nletters = \"abcdefgh\"\npart = slice(2, 5)\nprint(\"sliceで取り出す:\", letters[part])"
   },
   {
    "name": "iterとnextで1つずつ取り出す",
    "code": "# iter() でイテレータを作り、next() で1つずつ取り出します\n# 終わったら既定値を返す書き方もあります\ncolors = iter([\"赤\", \"青\", \"黄\"])\nprint(next(colors))\nprint(next(colors))\nprint(next(colors, \"おしまい\"))\nprint(next(colors, \"おしまい\"))"
   },
   {
    "name": "aiterとanextで非同期に1つずつ取り出す",
    "code": "# aiter() と anext() は、非同期版の iter() と next() です\n# ここでは学習用に、コルーチンを手で進めて結果を受け取ります\nasync def messages():\n    for text in [\"到着\", \"確認\", \"完了\"]:\n        yield text\n\ndef drive(awaitable):\n    iterator = awaitable.__await__()\n    try:\n        iterator.send(None)\n    except StopIteration as finished:\n        return finished.value\n\nstream = aiter(messages())\nprint(drive(anext(stream)))\nprint(drive(anext(stream)))\nprint(drive(anext(stream, \"おしまい\")))"
   },
   {
    "name": "breakpointとhelpと終了系の安全な扱い",
    "code": "# breakpoint() はデバッガを呼ぶ入口です\n# ここではフックを差し替えて、止まらずに動きだけ確認します\nimport sys, io, contextlib\n\nsys.breakpointhook = lambda: print(\"breakpointのフックが呼ばれました\")\nbreakpoint()\n\n# help() は説明文を表示します。長くなるので先頭だけ見ます\nbuffer = io.StringIO()\nwith contextlib.redirect_stdout(buffer):\n    help(str.upper)\nprint(buffer.getvalue().splitlines()[0])\n\n# copyright / credits / license は案内表示用のオブジェクトです\n# 呼び出すと長い文章や対話が始まるので、ここでは姿だけ確認します\ntry:\n    print(\"copyright :\", repr(copyright).strip().splitlines()[0][:40])\n    print(\"credits :\", repr(credits).strip().splitlines()[0][:40])\n    print(\"license :\", repr(license).strip().splitlines()[0][:40])\nexcept NameError:\n    print(\"copyright / credits / license はこの環境にはありません\")\n\n# exit() と quit() は SystemExit を起こします。捕まえれば止まりません\nfor name, func in [(\"exit\", exit), (\"quit\", quit)]:\n    try:\n        func()\n    except SystemExit:\n        print(name, \"は SystemExit を起こしました\")"
   }
  ]
 },
 "py85": {
  "label": "主要モジュール関数の参考例",
  "items": [
   {
    "name": "mathの切り捨てと整数の平方根など",
    "code": "# math モジュールの、まだ出ていなかった関数たちです\nimport math\n\nprint(\"trunc（小数部を落とす）:\", math.trunc(-2.7))\nprint(\"fabs（絶対値）:\", math.fabs(-3.5))\nprint(\"isqrt（整数の平方根）:\", math.isqrt(50))\nprint(\"cbrt（立方根）:\", round(math.cbrt(27), 6))\nprint(\"prod（全部の積）:\", math.prod([2, 3, 4]))\nprint(\"fsum（正確な合計）:\", math.fsum([0.1, 0.2, 0.3]))"
   },
   {
    "name": "mathの近い値と無限大と特殊な関数",
    "code": "import math\n\nprint(\"isclose（だいたい等しい）:\", math.isclose(0.1 + 0.2, 0.3))\nprint(\"isfinite:\", math.isfinite(12.5), math.isfinite(math.inf))\nprint(\"isinf:\", math.isinf(math.inf))\nprint(\"isnan:\", math.isnan(math.nan))\nprint(\"copysign（符号を写す）:\", math.copysign(5, -1))\nprint(\"modf（小数部と整数部）:\", math.modf(3.25))\nmantissa, exponent = math.frexp(24.0)\nprint(\"frexp:\", mantissa, exponent)\nprint(\"ldexp（戻す）:\", math.ldexp(mantissa, exponent))\nprint(\"erf:\", round(math.erf(0.5), 4))\nprint(\"gamma:\", math.gamma(5))"
   },
   {
    "name": "randomの三角分布とビットとバイト列",
    "code": "import random\n\nrandom.seed(7)\nprint(\"triangular（三角分布）:\", round(random.triangular(0, 10, 3), 2))\nprint(\"getrandbits（ランダムなビット列）:\", random.getrandbits(8))\nprint(\"randbytes（ランダムなバイト列）:\", list(random.randbytes(4)))"
   },
   {
    "name": "statisticsの平均の種類と最頻値",
    "code": "import statistics\n\nscores = [70, 80, 80, 90, 90, 90, 100]\nprint(\"multimode（最頻値すべて）:\", statistics.multimode(scores))\nprint(\"variance（分散）:\", round(statistics.variance(scores), 2))\nprint(\"fmean（高速な平均）:\", statistics.fmean(scores))\nprint(\"harmonic_mean（調和平均）:\", round(statistics.harmonic_mean([2, 4]), 3))\nprint(\"geometric_mean（幾何平均）:\", round(statistics.geometric_mean([2, 8]), 3))\nprint(\"median_low:\", statistics.median_low([1, 3, 5, 7]))\nprint(\"median_high:\", statistics.median_high([1, 3, 5, 7]))"
   },
   {
    "name": "datetimeのisoweekdayで月曜始まりの曜日",
    "code": "# weekday() は月曜=0、isoweekday() は月曜=1 から始まります\nfrom datetime import date\n\nday = date(2026, 12, 16)\nprint(day, \"weekday:\", day.weekday())\nprint(day, \"isoweekday:\", day.isoweekday())\nnames = [\"月\", \"火\", \"水\", \"木\", \"金\", \"土\", \"日\"]\nprint(\"曜日:\", names[day.isoweekday() - 1], \"曜日\")"
   },
   {
    "name": "collectionsのnamedtupleとChainMapなど",
    "code": "from collections import namedtuple, OrderedDict, ChainMap, UserDict\n\nPoint = namedtuple(\"Point\", [\"x\", \"y\"])\npoint = Point(3, 4)\nprint(\"namedtuple:\", point, point.x, point.y)\n\nordered = OrderedDict()\nordered[\"朝\"] = \"体操\"\nordered[\"昼\"] = \"合唱\"\nordered.move_to_end(\"朝\")\nprint(\"OrderedDict:\", list(ordered.items()))\n\ndefaults = {\"色\": \"青\", \"大きさ\": \"中\"}\nchosen = {\"色\": \"赤\"}\nmerged = ChainMap(chosen, defaults)\nprint(\"ChainMap:\", merged[\"色\"], merged[\"大きさ\"])\n\nclass MyDict(UserDict):\n    pass\n\nprint(\"UserDict:\", MyDict({\"a\": 1}).data)"
   },
   {
    "name": "itertoolsのaccumulateとgroupbyとislice",
    "code": "from itertools import accumulate, groupby, islice, repeat\n\nprint(\"accumulate（累計）:\", list(accumulate([10, 20, 30, 40])))\nwords = [\"あめ\", \"あい\", \"かぜ\", \"かさ\"]\nfor head, group in groupby(words, key=lambda w: w[0]):\n    print(\"groupby:\", head, list(group))\nprint(\"islice（途中だけ）:\", list(islice(range(100), 3, 8)))\nprint(\"repeat（繰り返し）:\", list(repeat(\"星\", 3)))"
   },
   {
    "name": "itertoolsのpairwiseとbatchedと絞り込み",
    "code": "from itertools import pairwise, batched, compress, dropwhile, takewhile, filterfalse, starmap, tee\n\ntemps = [18, 21, 19, 24]\nprint(\"pairwise（隣同士）:\", list(pairwise(temps)))\nprint(\"batched（まとめる）:\", list(batched(range(7), 3)))\nprint(\"compress（印のある物だけ）:\", list(compress([\"朝\", \"昼\", \"夜\"], [1, 0, 1])))\nprint(\"dropwhile:\", list(dropwhile(lambda n: n < 20, temps)))\nprint(\"takewhile:\", list(takewhile(lambda n: n < 20, temps)))\nprint(\"filterfalse:\", list(filterfalse(lambda n: n % 2 == 0, range(8))))\nprint(\"starmap:\", list(starmap(pow, [(2, 3), (3, 2)])))\nfirst, second = tee([1, 2, 3])\nprint(\"tee:\", list(first), list(second))"
   },
   {
    "name": "functoolsのreduceとcacheで計算を覚える",
    "code": "from functools import reduce, lru_cache, cache, wraps\n\nprint(\"reduce（畳み込む）:\", reduce(lambda a, b: a + b, [1, 2, 3, 4], 100))\n\n@lru_cache(maxsize=None)\ndef fib(number):\n    return number if number < 2 else fib(number - 1) + fib(number - 2)\n\nprint(\"lru_cache付きfib:\", fib(20), fib.cache_info())\n\n@cache\ndef square(number):\n    return number * number\n\nprint(\"cache付きsquare:\", square(9))\n\ndef announce(func):\n    @wraps(func)\n    def wrapper(*args, **kwargs):\n        print(\"呼び出し:\", func.__name__)\n        return func(*args, **kwargs)\n    return wrapper\n\n@announce\ndef hello():\n    return \"こんにちは\"\n\nprint(hello())"
   },
   {
    "name": "functoolsのsingledispatchとtotal_ordering",
    "code": "from functools import singledispatch, total_ordering, cmp_to_key\n\n@singledispatch\ndef describe(value):\n    return \"その他の型です\"\n\n@describe.register\ndef _(value: str):\n    return f\"文字列「{value}」です\"\n\n@describe.register\ndef _(value: list):\n    return f\"要素{len(value)}個のリストです\"\n\nprint(describe(\"あかり\"))\nprint(describe([1, 2, 3]))\nprint(describe(42))\n\n@total_ordering\nclass Box:\n    def __init__(self, size):\n        self.size = size\n    def __eq__(self, other):\n        return self.size == other.size\n    def __lt__(self, other):\n        return self.size < other.size\n\nprint(\"Boxの比較:\", Box(3) < Box(5), Box(5) >= Box(5))\nwords = [\"ccc\", \"a\", \"bb\"]\nprint(\"cmp_to_key:\", sorted(words, key=cmp_to_key(lambda a, b: len(a) - len(b))))"
   },
   {
    "name": "re.compileでパターンを作って使い回す",
    "code": "# re.compile() は、正規表現を先に翻訳して使い回せる形にします\nimport re\n\npattern = re.compile(r\"\\d+\")\ntext = \"りんご3個とみかん12個\"\nprint(\"数字だけ取り出す:\", pattern.findall(text))\nprint(\"置き換える:\", pattern.sub(\"#\", text))\nprint(\"最初に合う場所:\", pattern.search(text).group())"
   },
   {
    "name": "jsonのdumpとloadとEncoderとDecoder",
    "code": "# dump / load はファイルのような流れへ、dumps / loads は文字列へ変換します\nimport io, json\n\ndata = {\"店名\": \"あかり商店\", \"在庫\": 12}\nbuffer = io.StringIO()\njson.dump(data, buffer, ensure_ascii=False)\nprint(\"dumpした文字列:\", buffer.getvalue())\nbuffer.seek(0)\nprint(\"loadで戻す:\", json.load(buffer))\n\nclass CompactEncoder(json.JSONEncoder):\n    def encode(self, obj):\n        return super().encode(obj).replace(\" \", \"\")\n\nprint(\"JSONEncoder:\", CompactEncoder(ensure_ascii=False).encode(data))\nprint(\"JSONDecoder:\", json.JSONDecoder().decode('{\"a\": 1}'))"
   },
   {
    "name": "pathlibでファイルを作って読み書きする",
    "code": "# 一時フォルダの中で、ファイル操作の基本を一通り試します\nimport tempfile\nfrom pathlib import Path\n\nprint(\"今いる場所:\", Path.cwd().name or \"（ルート）\")\nwith tempfile.TemporaryDirectory() as folder:\n    base = Path(folder)\n    print(\"フォルダ？\", base.is_dir(), \"存在する？\", base.exists())\n    memo = base / \"memo.txt\"\n    memo.write_text(\"散歩の記録\", encoding=\"utf-8\")\n    print(\"ファイル？\", memo.is_file())\n    print(\"読み直す:\", memo.read_text(encoding=\"utf-8\"))\n    print(\"名前の部品:\", memo.name, memo.stem, memo.suffix, memo.parent.name == base.name)\n    sub = base / \"sub\"\n    sub.mkdir()\n    (sub / \"note.txt\").write_text(\"メモ\", encoding=\"utf-8\")\n    print(\"glob:\", [p.name for p in base.glob(\"*.txt\")])\n    print(\"rglob:\", sorted(p.name for p in base.rglob(\"*.txt\")))\n    print(\"大きさ:\", memo.stat().st_size, \"バイト\")\n    moved = base / \"renamed.txt\"\n    memo.rename(moved)\n    print(\"名前を変えた後:\", moved.exists(), memo.exists())\n    moved.unlink()\n    print(\"消した後:\", moved.exists())"
   },
   {
    "name": "heapqとbisectの残りの関数",
    "code": "import heapq, bisect\n\nscores = [55, 90, 70, 85, 60]\nprint(\"nlargest（大きい順に3つ）:\", heapq.nlargest(3, scores))\nprint(\"nsmallest（小さい順に2つ）:\", heapq.nsmallest(2, scores))\nheap = [10, 20, 30]\nheapq.heapify(heap)\nprint(\"heappushpop:\", heapq.heappushpop(heap, 15), heap)\nprint(\"heapreplace:\", heapq.heapreplace(heap, 5), heap)\n\nordered = [10, 20, 20, 30]\nprint(\"bisect_left:\", bisect.bisect_left(ordered, 20))\nprint(\"bisect_right:\", bisect.bisect_right(ordered, 20))\nbisect.insort(ordered, 25)\nprint(\"insortの後:\", ordered)"
   },
   {
    "name": "stringとtextwrapで文章を整える",
    "code": "import string, textwrap\n\nprint(\"ascii_lettersの一部:\", string.ascii_letters[:6])\nprint(\"digits:\", string.digits)\nprint(\"punctuationの一部:\", string.punctuation[:8])\ntemplate = string.Template(\"$name さんは $count 個買いました\")\nprint(\"Template:\", template.substitute(name=\"ミオ\", count=3))\nprint(\"capwords:\", string.capwords(\"hello python world\"))\nlong_text = \"あかり商店では、毎朝焼きたてのパンと、季節の果物を使ったジャムを用意しています。\"\nprint(\"wrap:\")\nfor line in textwrap.wrap(long_text, width=18):\n    print(\" \", line)\nprint(\"shorten:\", textwrap.shorten(long_text, width=20, placeholder=\"…\"))\nprint(\"dedent:\", repr(textwrap.dedent(\"    一行目\\n    二行目\")))\nprint(\"indent:\")\nprint(textwrap.indent(\"一行目\\n二行目\", \"> \"))"
   },
   {
    "name": "typingのOptionalとLiteralとTypedDictなど",
    "code": "# typing は型ヒントのための部品集です。実行時の動きは変わりません\nfrom typing import Optional, Union, Literal, Final, TypedDict, Protocol, cast, get_type_hints\n\nMAX_SEATS: Final = 40\n\nclass MenuItem(TypedDict):\n    name: str\n    price: int\n\nclass Greeter(Protocol):\n    def greet(self) -> str: ...\n\ndef find_price(name: str) -> Optional[int]:\n    menu: dict[str, MenuItem] = {\"パン\": {\"name\": \"パン\", \"price\": 180}}\n    item = menu.get(name)\n    return item[\"price\"] if item else None\n\ndef set_size(size: Literal[\"S\", \"M\", \"L\"]) -> str:\n    return f\"{size}サイズです\"\n\ndef to_text(value: Union[int, str]) -> str:\n    return str(value)\n\nprint(\"席数の上限:\", MAX_SEATS)\nprint(\"パンの値段:\", find_price(\"パン\"), \"／無い物:\", find_price(\"ケーキ\"))\nprint(set_size(\"M\"), to_text(42))\nprint(\"cast:\", cast(int, 3.0) + 1)\nprint(\"型ヒントの記録:\", get_type_hints(find_price))"
   }
  ]
 },
 "py86": {
  "label": "Python 3.13・3.14の新機能（対応確認付き）",
  "items": [
   {
    "name": "Python 3.13のmath.fmaとcopy.replace",
    "code": "# このツールの実行環境は Python 3.12 系です\n# 3.13 で増えた関数は、有るかどうか確認してから使います\nimport math, copy\nfrom dataclasses import dataclass\n\nif hasattr(math, \"fma\"):\n    print(\"math.fma:\", math.fma(1.5, 4.0, 2.0))\nelse:\n    print(\"math.fma は Python 3.13 から使えます（今は x*y+z で代用）\")\n    print(\"代用の計算:\", 1.5 * 4.0 + 2.0)\n\n@dataclass\nclass Chair:\n    color: str\n    legs: int\n\nchair = Chair(\"青\", 4)\nif hasattr(copy, \"replace\"):\n    print(\"copy.replace:\", copy.replace(chair, color=\"赤\"))\nelse:\n    print(\"copy.replace は Python 3.13 から使えます（今の椅子:\", chair, \"）\")"
   },
   {
    "name": "Python 3.13のstatistics.kdeとbatchedのstrict",
    "code": "import statistics\nfrom itertools import batched\n\ndata = [2.0, 2.5, 3.0, 3.5, 4.0, 4.5]\nif hasattr(statistics, \"kde\"):\n    density = statistics.kde(data)\n    print(\"kde（密度の推定）:\", round(density(3.0), 3))\n    print(\"kde_random:\", round(next(statistics.kde_random(data)), 2))\nelse:\n    print(\"statistics.kde は Python 3.13 から使えます\")\n    print(\"今は平均で代用:\", statistics.mean(data))\n\nprint(\"batched:\", list(batched([1, 2, 3, 4, 5], 2)))\ntry:\n    print(\"batched strict:\", list(batched([1, 2, 3, 4], 2, strict=True)))\nexcept TypeError:\n    print(\"batched の strict は Python 3.13 から使えます\")"
   },
   {
    "name": "Python 3.13のbase64.z85とglob.translateとTypeIs",
    "code": "import base64, glob, typing\n\nraw = b\"hello world!\"\nif hasattr(base64, \"z85encode\"):\n    encoded = base64.z85encode(raw)\n    print(\"z85encode:\", encoded)\n    print(\"z85decode:\", base64.z85decode(encoded))\nelse:\n    print(\"base64.z85encode は Python 3.13 から使えます\")\n    print(\"今は通常のbase64:\", base64.b64encode(raw))\n\nif hasattr(glob, \"translate\"):\n    print(\"glob.translate:\", glob.translate(\"*.txt\"))\nelse:\n    print(\"glob.translate は Python 3.13 から使えます\")\n\nprint(\"typing.TypeIs が有る？\", hasattr(typing, \"TypeIs\"))"
   },
   {
    "name": "Python 3.14のannotationlibで型ヒントを読む",
    "code": "# annotationlib は Python 3.14 の新しいモジュールです\ndef delivery_fee(distance_km: float, urgent: bool = False) -> int:\n    return 300 + int(distance_km * 40)\n\ntry:\n    from annotationlib import get_annotations, Format\n    print(\"annotationlib:\", get_annotations(delivery_fee, format=Format.STRING))\nexcept ImportError:\n    print(\"annotationlib は Python 3.14 から使えます\")\n    print(\"今は __annotations__ で代用:\", delivery_fee.__annotations__)"
   },
   {
    "name": "Python 3.14のcompression.zstdで圧縮する",
    "code": "# compression.zstd は Python 3.14 の新しい圧縮モジュールです\ntext = \"あかり商店の案内です。\" * 10\ntry:\n    from compression import zstd\n    packed = zstd.compress(text.encode(\"utf-8\"))\n    print(\"zstdで圧縮:\", len(text.encode(\"utf-8\")), \"->\", len(packed), \"バイト\")\n    print(\"戻すと一致？\", zstd.decompress(packed).decode(\"utf-8\") == text)\nexcept ImportError:\n    import zlib\n    packed = zlib.compress(text.encode(\"utf-8\"))\n    print(\"compression.zstd は Python 3.14 から使えます（今はzlibで代用）\")\n    print(\"zlibで圧縮:\", len(text.encode(\"utf-8\")), \"->\", len(packed), \"バイト\")"
   },
   {
    "name": "Python 3.14のt文字列とconcurrent.interpreters",
    "code": "# t文字列（テンプレート文字列）は Python 3.14 の新しい書き方です\n# 古い環境では文法エラーになるため、文字列として組み立てて確認します\nimport sys\n\nprint(\"今のPython:\", sys.version_info.major, \".\", sys.version_info.minor)\nif sys.version_info >= (3, 14):\n    from string.templatelib import Template\n    name = \"ミオ\"\n    template = eval('t\"こんにちは {name} さん\"')\n    print(\"t文字列の型:\", type(template).__name__, isinstance(template, Template))\nelse:\n    print(\"t文字列と string.templatelib は Python 3.14 から使えます\")\n    name = \"ミオ\"\n    print(\"今はf文字列で代用:\", f\"こんにちは {name} さん\")\n\ntry:\n    from concurrent import interpreters\n    print(\"concurrent.interpreters が使えます\")\nexcept ImportError:\n    print(\"concurrent.interpreters は Python 3.14 から使えます\")"
   },
   {
    "name": "Python 3.15のfrozendictとsentinel",
    "code": "# frozendict と sentinel は Python 3.15 の新しい組み込み関数です\n# このツールの実行環境（Pyodide、Python 3.12系）には無いため、\n# 有るかどうか確認してから使い、無い場合は代用で同じ考え方を示します\nimport sys\nfrom types import MappingProxyType\n\nprint(\"今のPython:\", sys.version_info.major, \".\", sys.version_info.minor)\n\n# frozendict: 変更できない辞書\nif sys.version_info >= (3, 15):\n    menu = frozendict({\"コーヒー\": 400, \"紅茶\": 350})\n    print(\"frozendict:\", dict(menu))\nelse:\n    menu = MappingProxyType({\"コーヒー\": 400, \"紅茶\": 350})\n    print(\"frozendict は Python 3.15 から使えます（今はMappingProxyTypeで代用）\")\n    print(\"変更できない辞書:\", dict(menu))\ntry:\n    menu[\"コーヒー\"] = 999\nexcept TypeError:\n    print(\"書き換えようとするとTypeErrorになります\")\n\n# sentinel: 「値が渡されなかった」ことを示す目印専用の値\nif sys.version_info >= (3, 15):\n    NOT_SET = sentinel(\"NOT_SET\")\nelse:\n    NOT_SET = object()\n    print(\"sentinel は Python 3.15 から使えます（今はobject()で代用）\")\n\ndef order(item, sugar=NOT_SET):\n    if sugar is NOT_SET:\n        print(item, \"（砂糖の指定なし）\")\n    else:\n        print(item, \"砂糖\", sugar, \"個\")\n\norder(\"コーヒー\")\norder(\"紅茶\", sugar=0)\n"
   }
  ]
 },
 "py87": {
  "label": "組み込み型・定数・例外の参考例",
  "items": [
   {
    "name": "組み込み定数True・False・None・Ellipsis・NotImplemented・__debug__",
    "code": "# 組み込み定数は、最初から用意されている特別な値です\nprint(\"真と偽:\", True, False)\nprint(\"値が無い:\", None)\nprint(\"省略の印:\", Ellipsis, ... is Ellipsis)\nprint(\"最適化なしで実行中？\", __debug__)\n\n# NotImplemented は「その演算は実装していない」という返事です\n# 真偽判定には使わず、演算の特殊メソッドから返します\nclass Coin:\n    def __init__(self, yen):\n        self.yen = yen\n    def __add__(self, other):\n        if not isinstance(other, Coin):\n            return NotImplemented\n        return Coin(self.yen + other.yen)\n\nprint(\"硬貨の合計:\", (Coin(100) + Coin(50)).yen, \"円\")\ntry:\n    Coin(100) + 50\nexcept TypeError:\n    print(\"数値とは足せないので TypeError になりました\")\n"
   },
   {
    "name": "整数と小数のメソッド（bit_count・to_bytesなど）",
    "code": "# 整数・小数・複素数にも、便利なメソッドと属性があります\nn = 19\nprint(\"2進数:\", bin(n), \"1の個数:\", n.bit_count(), \"必要な桁数:\", n.bit_length())\nprint(\"バイト列へ:\", n.to_bytes(2, \"big\"), \"戻す:\", int.from_bytes(b\"\\x00\\x13\", \"big\"))\nprint(\"分数として:\", n.as_integer_ratio(), \"分子と分母:\", n.numerator, n.denominator)\nprint(\"実部と虚部:\", n.real, n.imag, \"整数値？\", n.is_integer())\n\nx = 3.25\nprint(\"小数の分数:\", x.as_integer_ratio(), \"整数値？\", x.is_integer(), (4.0).is_integer())\nprint(\"16進文字列:\", x.hex(), \"戻す:\", float.fromhex(x.hex()))\nz = complex(3, 4)\nprint(\"複素数:\", z, \"実部:\", z.real, \"虚部:\", z.imag, \"共役:\", z.conjugate())\n\n# float.from_number / complex.from_number は Python 3.14 からです\nif hasattr(float, \"from_number\"):\n    print(\"from_number:\", float.from_number(7), complex.from_number(7))\nelse:\n    print(\"float.from_number は Python 3.14 から使えます（今は float() で代用）\")\n    print(\"代用:\", float(7), complex(7))\n"
   },
   {
    "name": "文字列メソッドの残り（casefold・removeprefixなど）",
    "code": "# 文字列のメソッドをまとめて確認します\nword = \"  Straße  \"\nprint(\"casefold:\", word.strip().casefold())\nprint(\"swapcase:\", \"AbC\".swapcase(), \"capitalize:\", \"hELLO\".capitalize())\nprint(\"encode:\", \"星\".encode(\"utf-8\"))\nprint(\"expandtabs:\", \"a\\tb\".expandtabs(4).replace(\" \", \"_\"))\nprint(\"format_map:\", \"{name}は{price}円\".format_map({\"name\": \"パン\", \"price\": 180}))\nprint(\"maketransとtranslate:\", \"abc\".translate(str.maketrans(\"abc\", \"xyz\")))\nprint(\"partition:\", \"a=b=c\".partition(\"=\"), \"rpartition:\", \"a=b=c\".rpartition(\"=\"))\nprint(\"removeprefix:\", \"TestHook\".removeprefix(\"Test\"), \"removesuffix:\", \"MiscTests\".removesuffix(\"Tests\"))\nprint(\"rfindとrindex:\", \"banana\".rfind(\"na\"), \"banana\".rindex(\"na\"))\nprint(\"lstripとrstrip:\", \"xxhelloxx\".lstrip(\"x\"), \"xxhelloxx\".rstrip(\"x\"))\nprint(\"rsplit:\", \"a,b,c\".rsplit(\",\", 1))\nprint(\"splitlines:\", \"一行目\\n二行目\".splitlines())\nchecks = [\"abc123\", \"abc\", \"123\", \"½\", \"²\", \" \", \"Title Case\", \"name_1\"]\nfor text in checks:\n    print(repr(text), \"英数字\", text.isalnum(), \"文字\", text.isalpha(),\n          \"ASCII\", text.isascii(), \"10進\", text.isdecimal(), \"数字\", text.isdigit(),\n          \"数値\", text.isnumeric(), \"空白\", text.isspace(), \"表示可\", text.isprintable(),\n          \"名前可\", text.isidentifier(), \"題字形\", text.istitle())\n"
   },
   {
    "name": "bytesとbytearrayのメソッド（decode・fromhex・resizeなど）",
    "code": "# bytes は変更できないバイト列、bytearray は変更できるバイト列です\nraw = bytes.fromhex(\"48656c6c6f\")\nprint(\"fromhex:\", raw, \"decode:\", raw.decode(\"utf-8\"), \"hex:\", raw.hex())\ndata = bytearray(b\"Hello\")\nprint(\"capitalize:\", data.capitalize(), \"swapcase:\", data.swapcase())\nprint(\"lstripとrstrip:\", b\"xxdataxx\".lstrip(b\"x\"), b\"xxdataxx\".rstrip(b\"x\"))\nprint(\"partitionとrpartition:\", b\"a=b=c\".partition(b\"=\"), b\"a=b=c\".rpartition(b\"=\"))\nprint(\"removeprefixとremovesuffix:\", b\"TestHook\".removeprefix(b\"Test\"), b\"MiscTests\".removesuffix(b\"Tests\"))\nprint(\"rfindとrindex:\", b\"banana\".rfind(b\"na\"), b\"banana\".rindex(b\"na\"))\nprint(\"rsplit:\", b\"a,b,c\".rsplit(b\",\", 1), \"splitlines:\", b\"one\\ntwo\".splitlines())\nprint(\"expandtabs:\", b\"a\\tb\".expandtabs(4))\nprint(\"maketransとtranslate:\", b\"abc\".translate(bytes.maketrans(b\"abc\", b\"xyz\")))\nfor value in [b\"abc123\", b\"abc\", b\"123\", b\" \", b\"Title Case\"]:\n    print(value, \"英数字\", value.isalnum(), \"文字\", value.isalpha(),\n          \"ASCII\", value.isascii(), \"数字\", value.isdigit(),\n          \"空白\", value.isspace(), \"題字形\", value.istitle())\n\n# bytearray.resize は Python 3.14 からです\ngrow = bytearray(b\"abc\")\nif hasattr(grow, \"resize\"):\n    grow.resize(5)\n    print(\"resize後:\", grow)\nelse:\n    grow += b\"\\x00\\x00\"\n    print(\"resize は Python 3.14 から使えます（今は足して代用）:\", grow)\n"
   },
   {
    "name": "memoryviewの属性とメソッド（shape・tolist・castなど）",
    "code": "# memoryview は、コピーせずに中身を見る窓です\nimport array\n\ndata = bytearray(b\"hello\")\nview = memoryview(data)\nprint(\"元の物と同じ？\", view.obj is data, \"読み専用？\", view.readonly)\nprint(\"形:\", view.shape, \"次元:\", view.ndim, \"1要素のバイト数:\", view.itemsize)\nprint(\"全体のバイト数:\", view.nbytes, \"形式:\", view.format)\nprint(\"連続している？\", view.contiguous, view.c_contiguous, view.f_contiguous)\nprint(\"ずれ情報:\", view.strides, view.suboffsets)\nprint(\"リスト化:\", view.tolist(), \"バイト列化:\", view.tobytes(), \"16進:\", view.hex())\nprint(\"読み専用の窓:\", memoryview(b\"abc\").toreadonly().readonly)\n\nnumbers = memoryview(array.array(\"i\", [10, 20, 30]))\nprint(\"数値の窓:\", numbers.tolist(), numbers.shape, numbers.itemsize)\n# count と index は Python 3.14 からです\nif hasattr(view, \"count\"):\n    print(\"countとindex:\", view.count(ord(\"l\")), view.index(ord(\"e\")))\nelse:\n    print(\"memoryview.count / index は Python 3.14 から使えます\")\n    print(\"今はリストで代用:\", view.tolist().count(ord(\"l\")), view.tolist().index(ord(\"e\")))\ncasted = memoryview(array.array(\"i\", [1, 2, 3, 4])).cast(\"B\")\nprint(\"castでバイトとして見る長さ:\", len(casted))\nview.release()\nprint(\"releaseで窓を閉じました\")\n"
   },
   {
    "name": "集合の演算メソッド（union・differenceなど）",
    "code": "# 集合は、重複のない集まりです。演算の名前でも書けます\na = {\"りんご\", \"みかん\", \"ぶどう\"}\nb = {\"みかん\", \"もも\"}\nprint(\"和集合 union:\", sorted(a.union(b)))\nprint(\"積集合 intersection:\", sorted(a.intersection(b)))\nprint(\"差集合 difference:\", sorted(a.difference(b)))\nprint(\"対称差 symmetric_difference:\", sorted(a.symmetric_difference(b)))\nprint(\"共通なし？\", a.isdisjoint({\"なし\"}), \"部分集合？\", {\"りんご\"}.issubset(a), \"上位集合？\", a.issuperset({\"りんご\"}))\n\nbox = {\"赤\", \"青\"}\nbox.add(\"黄\")\nbox.discard(\"緑\")  # 無くてもエラーになりません\nprint(\"addとdiscardの後:\", sorted(box))\nbox.update({\"白\"})\nbox.intersection_update({\"赤\", \"青\", \"白\"})\nprint(\"intersection_updateの後:\", sorted(box))\nbox.difference_update({\"青\"})\nprint(\"difference_updateの後:\", sorted(box))\nbox.symmetric_difference_update({\"赤\", \"黒\"})\nprint(\"symmetric_difference_updateの後:\", sorted(box))\nprint(\"frozensetも同じ演算:\", sorted(frozenset([1, 2]).union([3])))\n"
   },
   {
    "name": "辞書・スライス・rangeの属性（fromkeys・indices・startなど）",
    "code": "# 辞書の作り方と、範囲を表す値の属性を確認します\nstock = dict.fromkeys([\"パン\", \"牛乳\", \"卵\"], 0)\nstock[\"パン\"] = 3\nprint(\"fromkeysで作った在庫:\", stock)\n\npart = slice(1, 8, 2)\nprint(\"sliceの属性:\", part.start, part.stop, part.step)\nprint(\"実際に指す範囲:\", part.indices(10), list(range(10))[part])\n\nr = range(2, 11, 3)\nprint(\"rangeの属性:\", r.start, r.stop, r.step, list(r))\nprint(\"rangeのcountとindex:\", r.count(5), r.index(8))\nprint(\"タプルのcountとindex:\", (7, 7, 9).count(7), (7, 7, 9).index(9))\n"
   },
   {
    "name": "例外の階層（基底クラスと具象例外）",
    "code": "# 例外には親子関係があります。親で捕まえると子も捕まります\ngroups = {\n    \"基底\": [BaseException, Exception, ArithmeticError, BufferError, LookupError],\n    \"具象\": [AssertionError, AttributeError, EOFError, FloatingPointError,\n             GeneratorExit, ImportError, ModuleNotFoundError, IndexError,\n             KeyError, KeyboardInterrupt, MemoryError, NameError,\n             UnboundLocalError, NotImplementedError, OSError, OverflowError,\n             RecursionError, ReferenceError, RuntimeError, StopIteration,\n             StopAsyncIteration, SyntaxError, IndentationError, TabError,\n             SystemError, SystemExit, TypeError, ValueError, UnicodeError,\n             UnicodeDecodeError, UnicodeEncodeError, UnicodeTranslateError,\n             ZeroDivisionError],\n}\nfor label, classes in groups.items():\n    print(label, len(classes), \"種類:\", \", \".join(c.__name__ for c in classes))\n\nprint(\"ZeroDivisionErrorはArithmeticErrorの子？\", issubclass(ZeroDivisionError, ArithmeticError))\nprint(\"KeyErrorはLookupErrorの子？\", issubclass(KeyError, LookupError))\nprint(\"ModuleNotFoundErrorはImportErrorの子？\", issubclass(ModuleNotFoundError, ImportError))\ntry:\n    raise KeyError(\"無いキー\")\nexcept LookupError:\n    print(\"KeyErrorを親のLookupErrorで捕まえました\")\n\n# PythonFinalizationError は Python 3.13 からです\ntry:\n    print(\"PythonFinalizationError:\", PythonFinalizationError.__name__)\nexcept NameError:\n    print(\"PythonFinalizationError は Python 3.13 から使えます\")\n"
   },
   {
    "name": "OS例外と互換用の別名",
    "code": "# ファイルや接続の失敗は、OSError の子クラスで知らされます\nos_errors = [BlockingIOError, ChildProcessError, ConnectionError,\n             BrokenPipeError, ConnectionAbortedError, ConnectionRefusedError,\n             ConnectionResetError, FileExistsError, FileNotFoundError,\n             InterruptedError, IsADirectoryError, NotADirectoryError,\n             PermissionError, ProcessLookupError, TimeoutError]\nprint(\"OS例外\", len(os_errors), \"種類:\", \", \".join(c.__name__ for c in os_errors))\nprint(\"全部OSErrorの子？\", all(issubclass(c, OSError) for c in os_errors))\nprint(\"接続系はConnectionErrorの子？\",\n      issubclass(ConnectionRefusedError, ConnectionError))\n\n# EnvironmentError と IOError は OSError の別名です\nprint(\"EnvironmentErrorはOSErrorと同じ？\", EnvironmentError is OSError)\nprint(\"IOErrorはOSErrorと同じ？\", IOError is OSError)\ntry:\n    print(\"WindowsErrorはOSErrorと同じ？\", WindowsError is OSError)\nexcept NameError:\n    print(\"WindowsError は Windows でのみ使えます\")\n\ntry:\n    open(\"このファイルは存在しません.txt\")\nexcept FileNotFoundError as error:\n    print(\"捕まえた例外:\", type(error).__name__)\n"
   },
   {
    "name": "警告カテゴリと例外グループ",
    "code": "# 警告は、止めずに知らせるための例外の仲間です\nimport warnings\n\nwarning_classes = [Warning, UserWarning, DeprecationWarning,\n                   PendingDeprecationWarning, SyntaxWarning, RuntimeWarning,\n                   FutureWarning, ImportWarning, UnicodeWarning,\n                   EncodingWarning, BytesWarning, ResourceWarning]\nprint(\"警告\", len(warning_classes), \"種類:\", \", \".join(c.__name__ for c in warning_classes))\nprint(\"全部Warningの子？\", all(issubclass(c, Warning) for c in warning_classes))\n\nwith warnings.catch_warnings(record=True) as caught:\n    warnings.simplefilter(\"always\")\n    warnings.warn(\"確認用の警告です\", UserWarning)\n    print(\"受け取った警告:\", caught[0].category.__name__, str(caught[0].message))\n\n# 例外グループは、複数の例外をまとめて扱います（Python 3.11〜）\ntry:\n    raise ExceptionGroup(\"まとめて失敗\", [ValueError(\"値が違う\"), TypeError(\"型が違う\")])\nexcept* ValueError as group:\n    print(\"ValueErrorだけ分けて捕まえた:\", group.exceptions)\nexcept* TypeError as group:\n    print(\"TypeErrorだけ分けて捕まえた:\", group.exceptions)\nprint(\"BaseExceptionGroupはBaseExceptionの子？\", issubclass(BaseExceptionGroup, BaseException))\n"
   },
   {
    "name": "例外の属性とadd_note・with_traceback",
    "code": "# 例外には、原因や補足を付ける仕組みがあります\ntry:\n    try:\n        int(\"数字ではありません\")\n    except ValueError as original:\n        raise RuntimeError(\"読み取りに失敗しました\") from original\nexcept RuntimeError as error:\n    print(\"例外:\", error)\n    print(\"原因 __cause__:\", type(error.__cause__).__name__)\n    print(\"文脈 __context__:\", type(error.__context__).__name__)\n    print(\"文脈を隠す？\", error.__suppress_context__)\n    print(\"引数 args:\", error.args)\n    print(\"トレースバック有り？\", error.__traceback__ is not None)\n    if hasattr(error, \"add_note\"):\n        error.add_note(\"入力欄を確認してください\")\n        print(\"補足 __notes__:\", error.__notes__)\n    same = error.with_traceback(error.__traceback__)\n    print(\"with_tracebackは同じ例外を返す？\", same is error)\n\n# 属性の名前や対象を持つ例外もあります\ntry:\n    raise AttributeError(\"属性がありません\", name=\"color\", obj=\"りんご\")\nexcept AttributeError as error:\n    print(\"AttributeErrorの属性:\", error.name, error.obj)\n"
   },
   {
    "name": "真理値判定と比較とブール演算",
    "code": "# 何が偽とみなされるか、比較の連鎖、短絡評価を確認します\nvalues = [None, False, 0, 0.0, 0j, \"\", (), [], {}, set(), range(0), \"文字\", [0]]\nfor value in values:\n    print(repr(value), \"は\", \"真\" if value else \"偽\")\n\nx = 5\nprint(\"比較の連鎖 1 < x <= 5:\", 1 < x <= 5)\nprint(\"isと==の違い:\", [1] == [1], [1] is [1])\nprint(\"inとnot in:\", \"り\" in \"りんご\", \"な\" not in \"りんご\")\n\ndef check(label):\n    print(label, \"を調べました\")\n    return True\n\n# and は左が偽なら右を調べず、or は左が真なら右を調べません\nprint(\"短絡評価 and:\", False and check(\"右側\"))\nprint(\"短絡評価 or:\", True or check(\"右側\"))\nprint(\"not:\", not [], not [1])\n"
   }
  ]
 }
}
;
(function () {
  var select = document.getElementById('pySampleSelect');
  var search = document.getElementById('pySampleSearch');
  var list = document.getElementById('pySampleList');
  var count = document.getElementById('pySampleCount');
  if (!select || !list) return;
  Object.keys(window.GENGO_PY_SAMPLES).forEach(function (key) {
    var group = window.GENGO_PY_SAMPLES[key];
    var option = document.createElement('option');
    option.value = key;
    option.textContent = group.label + '（' + group.items.length + '）';
    select.appendChild(option);
  });
  var shownCount = 0;
  function openItem(item) {
    if (typeof addTab === 'function') addTab(item.name, item.code);
    if (typeof runFullCheck === 'function') runFullCheck();
    var editor = document.getElementById('editor');
    if (editor) editor.focus();
  }
  function render() {
    var word = search ? search.value.trim() : '';
    list.innerHTML = '';
    if (word) {
      /* 名前・分類だけでなく、コードの中の文字でも探す（関連度順） */
      var pool = [];
      Object.keys(window.GENGO_PY_SAMPLES).forEach(function (key) {
        var group = window.GENGO_PY_SAMPLES[key];
        group.items.forEach(function (item) {
          pool.push({ name: item.name, category: group.label, code: item.code, ref: item });
        });
      });
      var results = window.GengoSampleSearch.searchSamples(word, pool);
      if (count) {
        count.textContent = '「' + word + '」：' + results.length + '件（関連度順）' +
          (results.length > shownCount ? '／' + Math.min(shownCount, results.length) + '件を表示中' : '');
      }
      if (results.length === 0) {
        var empty = document.createElement('div');
        empty.className = 'py-sample-empty';
        empty.textContent = '「' + word + '」に合うサンプルはありませんでした。' +
          '別の言葉（例：print、天気、関数、リスト、辞書）で探すか、検索欄を空にすると分類ごとに選べます。';
        list.appendChild(empty);
        return;
      }
      results.slice(0, shownCount).forEach(function (result) {
        list.appendChild(window.GengoSampleSearch.resultElement(result, function () {
          openItem(result.ref);
        }));
      });
      var more = window.GengoSampleSearch.moreButton(
        Math.min(shownCount, results.length), results.length, function () {
          shownCount += window.GengoSampleSearch.PAGE_SIZE;
          render();
        });
      if (more) list.appendChild(more);
      return;
    }
    var items = window.GENGO_PY_SAMPLES[select.value].items;
    if (count) count.textContent = items.length + '件';
    items.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn-sub';
      button.textContent = item.name;
      button.addEventListener('click', function () { openItem(item); });
      list.appendChild(button);
    });
  }
  select.addEventListener('change', function () {
    if (search) search.value = '';
    render();
  });
  if (search) search.addEventListener('input', function () {
    shownCount = window.GengoSampleSearch.PAGE_SIZE;
    render();
  });
  shownCount = window.GengoSampleSearch.PAGE_SIZE;
  render();
})();
